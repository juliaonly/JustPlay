import { describe, expect, it } from 'vitest';

import type { LevelDefinition } from '../types/level';
import {
  formatChapterRank,
  formatLevelRank,
  getLevelRank,
  resolveLevelRankingTargets,
  summarizeLevelRanks,
} from './keysRanking';

const TEST_LEVEL: LevelDefinition = {
  id: 'grim-porch',
  index: 1,
  name: 'Foyer Key',
  hint: 'Open the first gate.',
  authoring: 'tiled',
  chapterId: 'chapter-1',
  chapterLabel: 'Chapter I - Foyer of Ash',
  world: {
    width: 1280,
    height: 720,
  },
  backgroundColor: '#140f18',
  rankingTargets: {
    goldTimeMs: 30000,
    silverTimeMs: 50000,
    goldMaxDeaths: 0,
    silverMaxDeaths: 1,
    goldMinLivesRemaining: 5,
    silverMinLivesRemaining: 4,
  },
  spawn: { x: 120, y: 610 },
  platforms: [],
  hazards: [],
  switches: [],
  doors: [],
  keys: [],
  checkpoints: [],
  collectibles: [],
  secrets: [],
  boxes: [],
  exit: { x: 1105, y: 560, width: 70, height: 110 },
};

describe('keysRanking', () => {
  it('returns unranked when the level has never been cleared', () => {
    expect(getLevelRank(TEST_LEVEL, null)).toBe('unranked');
    expect(formatLevelRank('unranked')).toBe('Unranked');
  });

  it('returns bronze when the level is cleared but misses silver targets', () => {
    expect(
      getLevelRank(TEST_LEVEL, {
        bestTimeMs: 70000,
        bestDeaths: 3,
        bestLivesRemaining: 2,
        lastCompletedAt: '2026-03-18T00:00:00.000Z',
      }),
    ).toBe('bronze');
  });

  it('returns silver and gold when the thresholds are met', () => {
    expect(
      getLevelRank(TEST_LEVEL, {
        bestTimeMs: 46000,
        bestDeaths: 1,
        bestLivesRemaining: 4,
        lastCompletedAt: '2026-03-18T00:00:00.000Z',
      }),
    ).toBe('silver');

    expect(
      getLevelRank(TEST_LEVEL, {
        bestTimeMs: 22000,
        bestDeaths: 0,
        bestLivesRemaining: 5,
        lastCompletedAt: '2026-03-18T00:00:00.000Z',
      }),
    ).toBe('gold');
  });

  it('summarizes chapter medals and resolves a chapter rank', () => {
    const summary = summarizeLevelRanks(
      [TEST_LEVEL, { ...TEST_LEVEL, id: 'spiked-hall', index: 2 }],
      (levelId) => {
        if (levelId === 'grim-porch') {
          return {
            bestTimeMs: 22000,
            bestDeaths: 0,
            bestLivesRemaining: 5,
            lastCompletedAt: '2026-03-18T00:00:00.000Z',
          };
        }

        return {
          bestTimeMs: 46000,
          bestDeaths: 1,
          bestLivesRemaining: 4,
          lastCompletedAt: '2026-03-18T00:00:00.000Z',
        };
      },
    );

    expect(summary).toEqual({
      gold: 1,
      silver: 1,
      bronze: 0,
      unranked: 0,
      chapterRank: 'silver',
    });
    expect(formatChapterRank(summary.chapterRank)).toBe('Silver Chapter');
  });

  it('derives fallback timing targets for legacy levels without explicit ranking metadata', () => {
    expect(
      resolveLevelRankingTargets({
        ...TEST_LEVEL,
        id: 'legacy-stage',
        rankingTargets: undefined,
        world: {
          width: 2000,
          height: 720,
        },
      }),
    ).toMatchObject({
      goldMaxDeaths: 0,
      silverMaxDeaths: 1,
      goldMinLivesRemaining: 5,
      silverMinLivesRemaining: 4,
    });
  });
});
