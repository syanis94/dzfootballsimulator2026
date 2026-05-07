export type ClubAssetChoice = {
  accent: string;
  id: string;
  name: string;
  primary: string;
  thumbnailUrl: string | null;
  url: string | null;
};

export type ClubResolvedAssets = {
  awayKit: ClubAssetChoice | null;
  crest: ClubAssetChoice | null;
  homeKit: ClubAssetChoice | null;
};

const assetAccent = '#8DFF1A';
const assetPrimary = '#07121F';
const assetRootKey = 'club-assets';
const crestAssetCount = 100;
const homeKitAssetCount = 10;
const awayKitAssetCount = 10;

export const crestChoices = Array.from({ length: crestAssetCount }, (_, index) => {
  const number = index + 1;
  return buildAssetChoice({
    fileName: `logo${number}.png`,
    folder: 'logos',
    id: `crest-${padAssetNumber(number)}`,
    name: `Logo ${padAssetNumber(number)}`,
  });
});

export const homeKitChoices = Array.from({ length: homeKitAssetCount }, (_, index) => {
  const number = index + 1;
  return buildAssetChoice({
    fileName: `maillot${number}.png`,
    folder: 'maillots',
    id: `home-${padAssetNumber(number)}`,
    name: `Maillot ${padAssetNumber(number)}`,
  });
});

export const awayKitChoices = Array.from({ length: awayKitAssetCount }, (_, index) => {
  const number = index + 1;
  const kitNumber = number + 10;
  return buildAssetChoice({
    fileName: `maillot${kitNumber}.png`,
    folder: 'maillots',
    id: `away-${padAssetNumber(number)}`,
    name: `Maillot ${padAssetNumber(kitNumber)}`,
  });
});

export const allClubAssetChoices = [
  ...crestChoices,
  ...homeKitChoices,
  ...awayKitChoices,
];

export function getClubSetupAssetsCatalog() {
  return {
    awayKits: awayKitChoices,
    crests: crestChoices,
    homeKits: homeKitChoices,
  };
}

export function resolveClubAssets(input: {
  awayKitId: string;
  crestId: string;
  homeKitId: string;
}): ClubResolvedAssets {
  return {
    awayKit: findAssetChoice(awayKitChoices, input.awayKitId),
    crest: findAssetChoice(crestChoices, input.crestId),
    homeKit: findAssetChoice(homeKitChoices, input.homeKitId),
  };
}

export function resolveCrestUrl(crestId: string | null | undefined) {
  return findAssetChoice(crestChoices, crestId)?.url ?? null;
}

export function buildStableClubAssetIds(seed: string, slotIndex = 0) {
  const hash = stableHash(seed || 'club');
  const crestOverflowOffset = Math.floor(slotIndex / crestChoices.length) * (hash % crestChoices.length);
  const kitOverflowOffset = Math.floor(slotIndex / (homeKitChoices.length * awayKitChoices.length)) *
    (hash % homeKitChoices.length);
  return {
    awayKitId: buildChoiceId(
      'away',
      wrapAssetNumber(
        Math.floor(slotIndex / homeKitChoices.length) + slotIndex * 3,
        awayKitChoices.length,
        kitOverflowOffset,
      ),
    ),
    crestId: buildChoiceId('crest', wrapAssetNumber(slotIndex, crestChoices.length, crestOverflowOffset)),
    homeKitId: buildChoiceId('home', wrapAssetNumber(slotIndex, homeKitChoices.length, kitOverflowOffset)),
  };
}

function findAssetChoice(choices: ClubAssetChoice[], id: string | null | undefined) {
  return choices.find((choice) => choice.id === id) ?? null;
}

function buildAssetChoice(input: {
  fileName: string;
  folder: 'logos' | 'maillots';
  id: string;
  name: string;
}): ClubAssetChoice {
  const key = `${assetRootKey}/${input.folder}/${input.fileName}`;
  const thumbnailKey = `${assetRootKey}/thumbs/${input.folder}/${input.fileName}`;

  return {
    accent: assetAccent,
    id: input.id,
    name: input.name,
    primary: assetPrimary,
    thumbnailUrl: buildPublicAssetUrl(thumbnailKey),
    url: buildPublicAssetUrl(key),
  };
}

function buildChoiceId(prefix: 'away' | 'crest' | 'home', number: number) {
  return `${prefix}-${padAssetNumber(number)}`;
}

function buildPublicAssetUrl(key: string) {
  const baseUrl = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, '');
  if (!baseUrl) {
    return null;
  }

  return `${baseUrl}/${key}`;
}

function padAssetNumber(value: number) {
  return String(value).padStart(2, '0');
}

function stableHash(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash;
}

function wrapAssetNumber(hash: number, count: number, offset: number) {
  return ((hash + offset) % count) + 1;
}
