import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import path from 'path';

const visibleTrophyAssetFiles = [
  'champion-wilaya.png',
  'champion-sector.png',
  'champion-regional.png',
  'champion-national-3.png',
  'champion-national-2.png',
  'champion-national-1.png',
  'cup-wilaya.png',
  'cup-regional.png',
  'cup-centre.png',
  'cup-east.png',
  'cup-west.png',
  'cup-south.png',
  'cup-algeria.png',
];

describe('club manager trophy assets', () => {
  it('uses a distinct PNG for every visible trophy title', () => {
    const trophiesDir = path.resolve(__dirname, '../../../../assets/trophies');
    const assetHashes = visibleTrophyAssetFiles.map((fileName) => {
      const fileBuffer = readFileSync(path.join(trophiesDir, fileName));
      return createHash('sha256').update(fileBuffer).digest('hex');
    });

    expect(new Set(assetHashes).size).toBe(visibleTrophyAssetFiles.length);
  });
});
