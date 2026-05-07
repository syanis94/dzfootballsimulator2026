import { createHash, createHmac } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import 'dotenv/config';

type R2Upload = {
  contentType: string;
  key: string;
  localPath: string;
};

const requiredEnv = [
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET_NAME',
] as const;
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(backendRoot, '..');
const mobileAssetsRoot = path.join(repoRoot, 'mobile', 'assets');
const crestAssetCount = 100;
const kitAssetCount = 20;

async function main() {
  const config = readConfig();
  const uploads = buildUploads();
  const missing = uploads.filter((upload) => !existsSync(upload.localPath));
  if (missing.length > 0) {
    throw new Error(`Miniatures introuvables: ${missing.map((upload) => path.relative(repoRoot, upload.localPath)).join(', ')}`);
  }

  for (const upload of uploads) {
    const body = await readFile(upload.localPath);
    await uploadToR2({
      body,
      contentType: upload.contentType,
      key: upload.key,
      ...config,
    });
    console.log(`Uploaded ${upload.key}`);
  }

  console.log(`Upload terminé: ${uploads.length} miniatures club dans le bucket R2.`);
}

function readConfig() {
  const missing = requiredEnv.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Variables R2 manquantes dans backend/.env: ${missing.join(', ')}`);
  }

  return {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    accountId: process.env.R2_ACCOUNT_ID!,
    bucketName: process.env.R2_BUCKET_NAME!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  };
}

function buildUploads(): R2Upload[] {
  const logos = Array.from({ length: crestAssetCount }, (_, index) => {
    const number = index + 1;
    return {
      contentType: 'image/png',
      key: `club-assets/thumbs/logos/logo${number}.png`,
      localPath: path.join(mobileAssetsRoot, 'logos-thumbs', `logo${number}.png`),
    };
  });
  const kits = Array.from({ length: kitAssetCount }, (_, index) => {
    const number = index + 1;
    return {
      contentType: 'image/png',
      key: `club-assets/thumbs/maillots/maillot${number}.png`,
      localPath: path.join(mobileAssetsRoot, 'maillots-thumbs', `maillot${number}.png`),
    };
  });

  return [...logos, ...kits];
}

async function uploadToR2(input: {
  accessKeyId: string;
  accountId: string;
  body: Buffer;
  bucketName: string;
  contentType: string;
  key: string;
  secretAccessKey: string;
}) {
  const host = `${input.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${input.bucketName}/${encodeS3Key(input.key)}`;
  const endpoint = `https://${host}${canonicalUri}`;
  const now = new Date();
  const amzDate = toAmzDate(now);
  const shortDate = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(input.body);
  const headers = {
    'cache-control': 'public, max-age=31536000, immutable',
    'content-length': String(input.body.length),
    'content-type': input.contentType,
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
  const signedHeaders = Object.keys(headers).sort().join(';');
  const canonicalHeaders = Object.keys(headers)
    .sort()
    .map((key) => `${key}:${headers[key as keyof typeof headers]}`)
    .join('\n');
  const canonicalRequest = [
    'PUT',
    canonicalUri,
    '',
    `${canonicalHeaders}\n`,
    signedHeaders,
    payloadHash,
  ].join('\n');
  const credentialScope = `${shortDate}/auto/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');
  const signature = hmacHex(getSigningKey(input.secretAccessKey, shortDate), stringToSign);
  const authorization = `AWS4-HMAC-SHA256 Credential=${input.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const response = await fetch(endpoint, {
    body: input.body,
    headers: {
      Authorization: authorization,
      ...headers,
    },
    method: 'PUT',
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Upload R2 échoué pour ${input.key}: ${response.status} ${response.statusText} ${body.slice(0, 300)}`);
  }
}

function encodeS3Key(key: string) {
  return key.split('/').map((part) => encodeURIComponent(part)).join('/');
}

function toAmzDate(date: Date) {
  return date.toISOString().replace(/[:-]|\.\d{3}/g, '');
}

function sha256Hex(value: Buffer | string) {
  return createHash('sha256').update(value).digest('hex');
}

function hmac(key: Buffer | string, value: string) {
  return createHmac('sha256', key).update(value).digest();
}

function hmacHex(key: Buffer | string, value: string) {
  return createHmac('sha256', key).update(value).digest('hex');
}

function getSigningKey(secretAccessKey: string, shortDate: string) {
  const dateKey = hmac(`AWS4${secretAccessKey}`, shortDate);
  const regionKey = hmac(dateKey, 'auto');
  const serviceKey = hmac(regionKey, 's3');
  return hmac(serviceKey, 'aws4_request');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
