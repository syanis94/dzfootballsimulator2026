import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  awayKitChoices,
  buildStableClubAssetIds,
  crestChoices,
  homeKitChoices,
  resolveClubAssets,
} from '../src/modules/clubs/club-assets.js';

describe('club assets catalog', () => {
  it('covers all generated logos and kits with stable ids', () => {
    assert.equal(crestChoices.length, 100);
    assert.equal(homeKitChoices.length, 10);
    assert.equal(awayKitChoices.length, 10);
    assert.equal(crestChoices.at(-1)?.id, 'crest-100');
    assert.equal(awayKitChoices.at(-1)?.name, 'Maillot 20');
  });

  it('includes thumbnail urls for lightweight selection screens', () => {
    assert.equal('thumbnailUrl' in (crestChoices[0] ?? {}), true);
    assert.equal('thumbnailUrl' in (homeKitChoices[0] ?? {}), true);
    assert.equal('thumbnailUrl' in (awayKitChoices[0] ?? {}), true);
  });

  it('resolves saved club visual ids without changing existing records', () => {
    const assets = resolveClubAssets({
      awayKitId: 'away-07',
      crestId: 'crest-09',
      homeKitId: 'home-04',
    });

    assert.equal(assets.crest?.name, 'Logo 09');
    assert.equal(assets.homeKit?.name, 'Maillot 04');
    assert.equal(assets.awayKit?.name, 'Maillot 17');
  });

  it('assigns deterministic but diverse visual ids to generated clubs', () => {
    const first = buildStableClubAssetIds('bot-06-1-usm-akbou', 0);
    const repeated = buildStableClubAssetIds('bot-06-1-usm-akbou', 0);
    const divisionAssets = [
      buildStableClubAssetIds('bot-06-1-usm-akbou', 0),
      buildStableClubAssetIds('bot-06-2-cr-el-kseur', 1),
      buildStableClubAssetIds('bot-06-3-nr-bordj-mira', 2),
      buildStableClubAssetIds('bot-06-4-irc-tichy', 3),
      buildStableClubAssetIds('bot-06-5-wr-seddouk', 4),
      buildStableClubAssetIds('bot-06-6-js-oued-ghir', 5),
    ];

    assert.deepEqual(first, repeated);
    assert.equal(new Set(divisionAssets.map((asset) => asset.crestId)).size >= 5, true);
    assert.equal(new Set(divisionAssets.map((asset) => `${asset.homeKitId}:${asset.awayKitId}`)).size >= 4, true);
    assert.ok(divisionAssets.every((asset) => resolveClubAssets(asset).crest));
    assert.ok(divisionAssets.every((asset) => resolveClubAssets(asset).homeKit));
    assert.ok(divisionAssets.every((asset) => resolveClubAssets(asset).awayKit));
  });
});
