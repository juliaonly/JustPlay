import twinBellsMap from '../../assets/tilemaps/keys/chapter-3/twin-bells.json';
import widowsKeysMap from '../../assets/tilemaps/keys/chapter-3/widows-keys.json';
import wakekeeperMap from '../../assets/tilemaps/keys/chapter-3/wakekeeper.json';
import lastWakeMap from '../../assets/tilemaps/keys/chapter-3/last-wake.json';

import { parseKeysTiledLevel } from './keysChapter1Authoring';

type KeysTiledLevelSource = Parameters<typeof parseKeysTiledLevel>[0];

export const KEYS_CHAPTER_3_TILEMAPS = [
  {
    key: 'keys-chapter-3-twin-bells',
    label: 'Keys Chapter 3 - Twin Bells',
    path: 'assets/tilemaps/keys/chapter-3/twin-bells.json',
  },
  {
    key: 'keys-chapter-3-widows-keys',
    label: "Keys Chapter 3 - Widow's Keys",
    path: 'assets/tilemaps/keys/chapter-3/widows-keys.json',
  },
  {
    key: 'keys-chapter-3-wakekeeper',
    label: 'Keys Chapter 3 - Wakekeeper',
    path: 'assets/tilemaps/keys/chapter-3/wakekeeper.json',
  },
  {
    key: 'keys-chapter-3-last-wake',
    label: 'Keys Chapter 3 - Last Wake',
    path: 'assets/tilemaps/keys/chapter-3/last-wake.json',
  },
] as const;

const CHAPTER_3_SOURCES = [
  {
    index: 9,
    assetKey: KEYS_CHAPTER_3_TILEMAPS[0].key,
    mapData: twinBellsMap as KeysTiledLevelSource['mapData'],
    rankingTargets: {
      goldTimeMs: 82000,
      silverTimeMs: 116000,
      goldMaxDeaths: 0,
      silverMaxDeaths: 1,
      goldMinLivesRemaining: 5,
      silverMinLivesRemaining: 4,
    },
  },
  {
    index: 10,
    assetKey: KEYS_CHAPTER_3_TILEMAPS[1].key,
    mapData: widowsKeysMap as KeysTiledLevelSource['mapData'],
    rankingTargets: {
      goldTimeMs: 90000,
      silverTimeMs: 126000,
      goldMaxDeaths: 0,
      silverMaxDeaths: 1,
      goldMinLivesRemaining: 5,
      silverMinLivesRemaining: 4,
    },
  },
  {
    index: 11,
    assetKey: KEYS_CHAPTER_3_TILEMAPS[2].key,
    mapData: wakekeeperMap as KeysTiledLevelSource['mapData'],
    rankingTargets: {
      goldTimeMs: 98000,
      silverTimeMs: 138000,
      goldMaxDeaths: 0,
      silverMaxDeaths: 1,
      goldMinLivesRemaining: 5,
      silverMinLivesRemaining: 4,
    },
  },
  {
    index: 12,
    assetKey: KEYS_CHAPTER_3_TILEMAPS[3].key,
    mapData: lastWakeMap as KeysTiledLevelSource['mapData'],
    rankingTargets: {
      goldTimeMs: 110000,
      silverTimeMs: 150000,
      goldMaxDeaths: 0,
      silverMaxDeaths: 2,
      goldMinLivesRemaining: 4,
      silverMinLivesRemaining: 3,
    },
  },
] as const;

export const KEYS_CHAPTER_3_LEVELS = CHAPTER_3_SOURCES.map((source) => parseKeysTiledLevel(source));
