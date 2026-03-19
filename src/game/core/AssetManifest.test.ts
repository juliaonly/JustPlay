import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { AUDIO_CATALOG } from './AudioCatalog';
import { JUSTPLAY_ASSET_MANIFEST, summarizeAssetManifest } from './AssetManifest';

describe('JUSTPLAY_ASSET_MANIFEST audio bank', () => {
  it('registers every external cue declared by the audio catalog', () => {
    const expectedKeys = Object.values(AUDIO_CATALOG)
      .filter((cue) => cue.assetPath)
      .map((cue) => cue.key)
      .sort();

    expect(JUSTPLAY_ASSET_MANIFEST.audio.map((asset) => asset.key).sort()).toEqual(expectedKeys);
  });

  it('points to audio files that exist on disk', () => {
    const allFilesExist = JUSTPLAY_ASSET_MANIFEST.audio.every((asset) =>
      asset.paths.every((relativePath) =>
        existsSync(resolve(process.cwd(), 'public', relativePath)),
      ),
    );

    expect(allFilesExist).toBe(true);
  });

  it('reports a required audio domain in the manifest summary', () => {
    const summary = summarizeAssetManifest(JUSTPLAY_ASSET_MANIFEST);

    expect(summary.audio).toBeGreaterThan(0);
    expect(summary.domains.audio.required).toBe(JUSTPLAY_ASSET_MANIFEST.audio.length);
    expect(summary.domains.audio.optional).toBe(0);
  });
});
