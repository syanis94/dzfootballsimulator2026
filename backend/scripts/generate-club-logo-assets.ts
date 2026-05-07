import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(backendRoot, '..');
const mobileAssetsRoot = path.join(repoRoot, 'mobile', 'assets');
const logosRoot = path.join(mobileAssetsRoot, 'logos');
const thumbsRoot = path.join(mobileAssetsRoot, 'logos-thumbs');
const tempRoot = path.join(os.tmpdir(), 'dz-match-club-logo-assets');
const crestAssetCount = 100;
const generatedStartIndex = 17;

const palettes = [
  ['#0B5D3B', '#F6F1D1', '#E63946'],
  ['#102A43', '#5EEAD4', '#F59E0B'],
  ['#2F1B5B', '#C4B5FD', '#22C55E'],
  ['#7F1D1D', '#F8FAFC', '#FACC15'],
  ['#064E3B', '#A7F3D0', '#38BDF8'],
  ['#111827', '#E5E7EB', '#84CC16'],
  ['#1D4ED8', '#DBEAFE', '#EF4444'],
  ['#92400E', '#FEF3C7', '#10B981'],
  ['#0F766E', '#CCFBF1', '#F97316'],
  ['#4C1D95', '#F5D0FE', '#06B6D4'],
  ['#831843', '#FCE7F3', '#FBBF24'],
  ['#164E63', '#CFFAFE', '#A3E635'],
];

async function main() {
  await mkdir(logosRoot, { recursive: true });
  await mkdir(thumbsRoot, { recursive: true });
  await rm(tempRoot, { recursive: true, force: true });
  await mkdir(tempRoot, { recursive: true });

  for (let index = generatedStartIndex; index <= crestAssetCount; index += 1) {
    const svgPath = path.join(tempRoot, `logo${index}.svg`);
    const pngPath = path.join(logosRoot, `logo${index}.png`);
    await writeFile(svgPath, buildLogoSvg(index), 'utf8');
    runMagick([svgPath, '-resize', '512x512', '-background', 'none', '-strip', pngPath]);
  }

  for (let index = 1; index <= crestAssetCount; index += 1) {
    const sourcePath = path.join(logosRoot, `logo${index}.png`);
    if (!existsSync(sourcePath)) {
      throw new Error(`Logo source missing: ${path.relative(repoRoot, sourcePath)}`);
    }
    runMagick([
      sourcePath,
      '-resize',
      '192x192',
      '-background',
      'none',
      '-strip',
      path.join(thumbsRoot, `logo${index}.png`),
    ]);
  }

  await rm(tempRoot, { recursive: true, force: true });
  console.log(`Generated ${crestAssetCount} club logo thumbnails and ${crestAssetCount - generatedStartIndex + 1} new full logos.`);
}

function buildLogoSvg(index: number) {
  const [primary, light, accent] = palettes[(index - 1) % palettes.length] ?? palettes[0];
  const secondary = palettes[(index + 3) % palettes.length]?.[0] ?? '#0F172A';
  const pattern = index % 6;
  const symbol = index % 8;
  const rotation = ((index * 17) % 38) - 19;
  const stripeOpacity = 0.38 + ((index % 4) * 0.09);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g${index}" x1="72" y1="36" x2="440" y2="476" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${primary}"/>
      <stop offset="1" stop-color="${secondary}"/>
    </linearGradient>
  </defs>
  <path d="M256 34 424 92v126c0 118-67 207-168 260C155 425 88 336 88 218V92L256 34Z" fill="url(#g${index})" stroke="${light}" stroke-width="18" stroke-linejoin="round"/>
  ${buildPattern(pattern, light, accent, stripeOpacity, rotation)}
  <path d="M256 58 395 106v104c0 98-53 171-139 218-86-47-139-120-139-218V106L256 58Z" fill="none" stroke="${accent}" stroke-width="8" stroke-linejoin="round" opacity="0.88"/>
  ${buildSymbol(symbol, light, accent, primary)}
</svg>`;
}

function buildPattern(type: number, light: string, accent: string, opacity: number, rotation: number) {
  if (type === 0) {
    return `<g opacity="${opacity}" transform="rotate(${rotation} 256 256)">
      <path d="M74 334 430 94v56L92 378Z" fill="${accent}"/>
      <path d="M86 404 438 166v30L104 420Z" fill="${light}"/>
    </g>`;
  }
  if (type === 1) {
    return `<g opacity="${opacity}">
      <path d="M124 116h58v282h-58zM226 80h60v360h-60zM330 116h58v282h-58z" fill="${accent}"/>
      <path d="M196 98h24v324h-24zM294 98h24v324h-24z" fill="${light}"/>
    </g>`;
  }
  if (type === 2) {
    return `<g opacity="${opacity}">
      <path d="M98 270c64-74 118-74 181 0s113 74 157 0v72c-57 54-108 50-165-18-55-65-104-67-173-3v-51Z" fill="${accent}"/>
      <path d="M102 210c54-42 111-38 169 16 56 53 106 54 150 2v36c-52 40-104 36-158-13-55-49-105-54-161-16v-25Z" fill="${light}"/>
    </g>`;
  }
  if (type === 3) {
    return `<g opacity="${opacity}">
      <path d="M256 74 303 196l129 9-100 82 32 126-108-70-108 70 32-126-100-82 129-9 47-122Z" fill="${accent}"/>
      <path d="M256 128 286 207l85 6-66 54 21 82-70-46-70 46 21-82-66-54 85-6 30-79Z" fill="${light}"/>
    </g>`;
  }
  if (type === 4) {
    return `<g opacity="${opacity}">
      <path d="M104 366 194 188l62 108 62-108 90 178H104Z" fill="${accent}"/>
      <path d="M169 348 214 260l42 72 42-72 45 88H169Z" fill="${light}"/>
    </g>`;
  }
  return `<g opacity="${opacity}">
    <path d="M118 174h276l-56 66 56 66H118l56-66-56-66Z" fill="${accent}"/>
    <path d="M154 218h204l-18 22 18 22H154l18-22-18-22Z" fill="${light}"/>
  </g>`;
}

function buildSymbol(type: number, light: string, accent: string, primary: string) {
  if (type === 0) {
    return `<circle cx="256" cy="256" r="70" fill="${light}" opacity="0.95"/><circle cx="256" cy="256" r="45" fill="${primary}"/><circle cx="256" cy="256" r="16" fill="${accent}"/>`;
  }
  if (type === 1) {
    return `<path d="M256 172c35 0 64 29 64 64 0 67-64 112-64 112s-64-45-64-112c0-35 29-64 64-64Z" fill="${light}"/><circle cx="256" cy="236" r="28" fill="${accent}"/>`;
  }
  if (type === 2) {
    return `<path d="M184 288c54-96 90-96 144 0-40-20-104-20-144 0Z" fill="${light}"/><path d="M206 304c34-34 66-34 100 0-26-8-74-8-100 0Z" fill="${accent}"/>`;
  }
  if (type === 3) {
    return `<path d="M256 166 277 232h69l-56 40 21 66-55-41-55 41 21-66-56-40h69l21-66Z" fill="${light}"/><path d="M256 208 267 240h34l-28 20 11 33-28-21-28 21 11-33-28-20h34l11-32Z" fill="${accent}"/>`;
  }
  if (type === 4) {
    return `<path d="M172 232h168l-42 82h-84l-42-82Z" fill="${light}"/><path d="M202 204h108l30 28H172l30-28Z" fill="${accent}"/>`;
  }
  if (type === 5) {
    return `<path d="M262 154 198 278h54l-16 82 78-134h-56l4-72Z" fill="${light}"/><path d="M259 202 232 258h38l-7 38 33-62h-37v-32Z" fill="${accent}"/>`;
  }
  if (type === 6) {
    return `<circle cx="256" cy="252" r="76" fill="${light}"/><path d="M256 190 312 230l-22 66h-68l-22-66 56-40Z" fill="${primary}"/><path d="M256 214 288 238l-13 38h-38l-13-38 32-24Z" fill="${accent}"/>`;
  }
  return `<path d="M176 220 256 168l80 52v96l-80 52-80-52v-96Z" fill="${light}"/><path d="M214 238 256 210l42 28v58l-42 28-42-28v-58Z" fill="${accent}"/>`;
}

function runMagick(args: string[]) {
  const result = spawnSync('magick', args, { encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`ImageMagick failed: ${result.stderr || result.stdout}`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
