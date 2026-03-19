import ashCheckpointMap from '../../assets/tilemaps/keys/chapter-2/ash-checkpoint.json';
import grimComboMap from '../../assets/tilemaps/keys/chapter-2/grim-combo.json';
import lanternForkMap from '../../assets/tilemaps/keys/chapter-2/lantern-fork.json';
import coffinRelayMap from '../../assets/tilemaps/keys/chapter-2/coffin-relay.json';

import { parseKeysTiledLevel } from './keysChapter1Authoring';

type KeysTiledLevelSource = Parameters<typeof parseKeysTiledLevel>[0];

export const KEYS_CHAPTER_2_TILEMAPS = [
  {
    key: 'keys-chapter-2-ash-checkpoint',
    label: 'Keys Chapter 2 - Ash Checkpoint',
    path: 'assets/tilemaps/keys/chapter-2/ash-checkpoint.json',
  },
  {
    key: 'keys-chapter-2-grim-combo',
    label: 'Keys Chapter 2 - Grim Combo',
    path: 'assets/tilemaps/keys/chapter-2/grim-combo.json',
  },
  {
    key: 'keys-chapter-2-lantern-fork',
    label: 'Keys Chapter 2 - Lantern Fork',
    path: 'assets/tilemaps/keys/chapter-2/lantern-fork.json',
  },
  {
    key: 'keys-chapter-2-coffin-relay',
    label: 'Keys Chapter 2 - Coffin Relay',
    path: 'assets/tilemaps/keys/chapter-2/coffin-relay.json',
  },
] as const;

const CHAPTER_2_SOURCES = [
  {
    index: 5,
    assetKey: KEYS_CHAPTER_2_TILEMAPS[0].key,
    mapData: ashCheckpointMap as KeysTiledLevelSource['mapData'],
    rankingTargets: {
      goldTimeMs: 50000,
      silverTimeMs: 75000,
      goldMaxDeaths: 0,
      silverMaxDeaths: 1,
      goldMinLivesRemaining: 5,
      silverMinLivesRemaining: 4,
    },
  },
  {
    index: 6,
    assetKey: KEYS_CHAPTER_2_TILEMAPS[1].key,
    mapData: grimComboMap as KeysTiledLevelSource['mapData'],
    rankingTargets: {
      goldTimeMs: 62000,
      silverTimeMs: 90000,
      goldMaxDeaths: 0,
      silverMaxDeaths: 1,
      goldMinLivesRemaining: 5,
      silverMinLivesRemaining: 4,
    },
  },
  {
    index: 7,
    assetKey: KEYS_CHAPTER_2_TILEMAPS[2].key,
    mapData: lanternForkMap as KeysTiledLevelSource['mapData'],
    rankingTargets: {
      goldTimeMs: 70000,
      silverTimeMs: 100000,
      goldMaxDeaths: 0,
      silverMaxDeaths: 1,
      goldMinLivesRemaining: 5,
      silverMinLivesRemaining: 4,
    },
  },
  {
    index: 8,
    assetKey: KEYS_CHAPTER_2_TILEMAPS[3].key,
    mapData: coffinRelayMap as KeysTiledLevelSource['mapData'],
    rankingTargets: {
      goldTimeMs: 76000,
      silverTimeMs: 108000,
      goldMaxDeaths: 0,
      silverMaxDeaths: 1,
      goldMinLivesRemaining: 5,
      silverMinLivesRemaining: 4,
    },
  },
];

export const KEYS_CHAPTER_2_LEVELS = CHAPTER_2_SOURCES.map((source) => parseKeysTiledLevel(source));
