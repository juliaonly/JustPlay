import Phaser from 'phaser';

import { AUDIO_CATALOG } from './AudioCatalog';
import { KEYS_CHAPTER_1_TILEMAPS } from '../levels/keysChapter1Authoring';
import { KEYS_CHAPTER_2_TILEMAPS } from '../levels/keysChapter2Authoring';
import { KEYS_CHAPTER_3_TILEMAPS } from '../levels/keysChapter3Authoring';

export type ManifestDomainKey = 'images' | 'atlases' | 'audio' | 'tilemaps';

interface BaseAssetDefinition {
  key: string;
  label: string;
  optional?: boolean;
}

export interface ImageAssetDefinition extends BaseAssetDefinition {
  type: 'image';
  path: string;
}

export interface AtlasAssetDefinition extends BaseAssetDefinition {
  type: 'atlas';
  texturePath: string;
  atlasPath: string;
}

export interface AudioAssetDefinition extends BaseAssetDefinition {
  type: 'audio';
  paths: string[];
}

export interface TilemapAssetDefinition extends BaseAssetDefinition {
  type: 'tilemapTiledJSON';
  path: string;
}

export interface AssetManifest {
  generatedTextures: string[];
  images: ImageAssetDefinition[];
  atlases: AtlasAssetDefinition[];
  audio: AudioAssetDefinition[];
  tilemaps: TilemapAssetDefinition[];
}

export interface ManifestEntry {
  key: string;
  label: string;
  type: ImageAssetDefinition['type'] | AtlasAssetDefinition['type'] | AudioAssetDefinition['type'] | TilemapAssetDefinition['type'];
  domain: ManifestDomainKey;
  optional: boolean;
}

export interface ManifestDomainSummary {
  queued: number;
  required: number;
  optional: number;
}

export interface AssetManifestSummary {
  generatedTextures: number;
  images: number;
  atlases: number;
  audio: number;
  tilemaps: number;
  externalAssets: number;
  requiredAssets: number;
  optionalAssets: number;
  domains: Record<ManifestDomainKey, ManifestDomainSummary>;
}

export const GENERATED_TEXTURE_KEYS = [
  'player-idle',
  'player-run-1',
  'player-run-2',
  'player-jump',
  'player-fall',
  'platform',
  'door-closed',
  'door-open',
  'switch-off',
  'switch-on',
  'key',
  'collectible',
  'checkpoint-off',
  'checkpoint-on',
  'box',
  'exit',
  'hazard',
  'panel',
] as const;

const AUDIO_MANIFEST_ENTRIES: AudioAssetDefinition[] = Object.entries(AUDIO_CATALOG)
  .filter(([, cue]) => cue.assetPath)
  .map(([cueId, cue]) => ({
    type: 'audio',
    key: cue.key,
    label: formatAudioCueLabel(cueId),
    paths: [cue.assetPath as string],
  }));

export const JUSTPLAY_ASSET_MANIFEST: AssetManifest = {
  generatedTextures: [...GENERATED_TEXTURE_KEYS],
  images: [
    {
      type: 'image',
      key: 'ui-lantern-crest',
      label: 'Hub lantern crest',
      path: 'assets/images/ui/lantern-crest.svg',
    },
    {
      type: 'image',
      key: 'ui-keys-gate',
      label: 'Keys gate sigil',
      path: 'assets/images/ui/keys-gate.svg',
    },
    {
      type: 'image',
      key: 'ui-adventure-obelisk',
      label: 'Adventure obelisk sigil',
      path: 'assets/images/ui/adventure-obelisk.svg',
    },
    {
      type: 'image',
      key: 'tileset-graybox-floor',
      label: 'Graybox floor tileset',
      path: 'assets/images/tilesets/graybox-floor.svg',
      optional: true,
    },
    {
      type: 'image',
      key: 'tileset-keys-chapter-floor',
      label: 'Keys chapter floor tileset',
      path: 'assets/images/tilesets/keys-chapter-floor.svg',
    },
  ],
  atlases: [],
  audio: AUDIO_MANIFEST_ENTRIES,
  tilemaps: [
    ...KEYS_CHAPTER_1_TILEMAPS.map((asset) => ({
      type: 'tilemapTiledJSON' as const,
      key: asset.key,
      label: asset.label,
      path: asset.path,
    })),
    ...KEYS_CHAPTER_2_TILEMAPS.map((asset) => ({
      type: 'tilemapTiledJSON' as const,
      key: asset.key,
      label: asset.label,
      path: asset.path,
    })),
    ...KEYS_CHAPTER_3_TILEMAPS.map((asset) => ({
      type: 'tilemapTiledJSON' as const,
      key: asset.key,
      label: asset.label,
      path: asset.path,
    })),
    {
      type: 'tilemapTiledJSON',
      key: 'shared-graybox-overview',
      label: 'Shared graybox overview',
      path: 'assets/tilemaps/shared/graybox-overview.json',
      optional: true,
    },
  ],
};

export function listManifestEntries(
  manifest: AssetManifest = JUSTPLAY_ASSET_MANIFEST,
): ManifestEntry[] {
  return [
    ...manifest.images.map((asset): ManifestEntry => ({
      key: asset.key,
      label: asset.label,
      type: asset.type,
      domain: 'images',
      optional: Boolean(asset.optional),
    })),
    ...manifest.atlases.map((asset): ManifestEntry => ({
      key: asset.key,
      label: asset.label,
      type: asset.type,
      domain: 'atlases',
      optional: Boolean(asset.optional),
    })),
    ...manifest.audio.map((asset): ManifestEntry => ({
      key: asset.key,
      label: asset.label,
      type: asset.type,
      domain: 'audio',
      optional: Boolean(asset.optional),
    })),
    ...manifest.tilemaps.map((asset): ManifestEntry => ({
      key: asset.key,
      label: asset.label,
      type: asset.type,
      domain: 'tilemaps',
      optional: Boolean(asset.optional),
    })),
  ];
}

export function createManifestEntryLookup(
  manifest: AssetManifest = JUSTPLAY_ASSET_MANIFEST,
): Map<string, ManifestEntry> {
  return new Map(listManifestEntries(manifest).map((entry) => [entry.key, entry]));
}

export function summarizeAssetManifest(
  manifest: AssetManifest = JUSTPLAY_ASSET_MANIFEST,
): AssetManifestSummary {
  const entries = listManifestEntries(manifest);
  const images = manifest.images.length;
  const atlases = manifest.atlases.length;
  const audio = manifest.audio.length;
  const tilemaps = manifest.tilemaps.length;
  const requiredAssets = entries.filter((entry) => !entry.optional).length;
  const optionalAssets = entries.filter((entry) => entry.optional).length;

  const domains = {
    images: summarizeManifestDomain(entries, 'images'),
    atlases: summarizeManifestDomain(entries, 'atlases'),
    audio: summarizeManifestDomain(entries, 'audio'),
    tilemaps: summarizeManifestDomain(entries, 'tilemaps'),
  } satisfies Record<ManifestDomainKey, ManifestDomainSummary>;

  return {
    generatedTextures: manifest.generatedTextures.length,
    images,
    atlases,
    audio,
    tilemaps,
    externalAssets: entries.length,
    requiredAssets,
    optionalAssets,
    domains,
  };
}

function summarizeManifestDomain(entries: ManifestEntry[], domain: ManifestDomainKey): ManifestDomainSummary {
  const domainEntries = entries.filter((entry) => entry.domain === domain);
  return {
    queued: domainEntries.length,
    required: domainEntries.filter((entry) => !entry.optional).length,
    optional: domainEntries.filter((entry) => entry.optional).length,
  };
}

export function queueAssetManifest(
  scene: Phaser.Scene,
  manifest: AssetManifest = JUSTPLAY_ASSET_MANIFEST,
): AssetManifestSummary {
  manifest.images.forEach((asset) => {
    scene.load.image(asset.key, asset.path);
  });

  manifest.atlases.forEach((asset) => {
    scene.load.atlas(asset.key, asset.texturePath, asset.atlasPath);
  });

  manifest.audio.forEach((asset) => {
    scene.load.audio(asset.key, asset.paths);
  });

  manifest.tilemaps.forEach((asset) => {
    scene.load.tilemapTiledJSON(asset.key, asset.path);
  });

  return summarizeAssetManifest(manifest);
}

function formatAudioCueLabel(cueId: string): string {
  return cueId
    .split('.')
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(' ');
}
