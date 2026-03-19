import type { LevelResultRecord } from '../systems/SaveSystem';
import type { LevelDefinition, LevelRankingTargets } from '../types/level';

export type LevelRank = 'gold' | 'silver' | 'bronze' | 'unranked';
export type ChapterRank = 'gold' | 'silver' | 'bronze' | 'in-progress';

export interface LevelRankSummary {
  gold: number;
  silver: number;
  bronze: number;
  unranked: number;
  chapterRank: ChapterRank;
}

const DEFAULT_GOLD_MAX_DEATHS = 0;
const DEFAULT_SILVER_MAX_DEATHS = 1;
const DEFAULT_GOLD_MIN_LIVES = 5;
const DEFAULT_SILVER_MIN_LIVES = 4;

export function resolveLevelRankingTargets(level: LevelDefinition): LevelRankingTargets {
  if (level.rankingTargets) {
    return level.rankingTargets;
  }

  const goldSeconds = Math.max(35, Math.round(level.world.width / 28));
  const silverSeconds = Math.max(goldSeconds + 15, Math.round(goldSeconds * 1.45));

  return {
    goldTimeMs: goldSeconds * 1000,
    silverTimeMs: silverSeconds * 1000,
    goldMaxDeaths: DEFAULT_GOLD_MAX_DEATHS,
    silverMaxDeaths: DEFAULT_SILVER_MAX_DEATHS,
    goldMinLivesRemaining: DEFAULT_GOLD_MIN_LIVES,
    silverMinLivesRemaining: DEFAULT_SILVER_MIN_LIVES,
  };
}

export function getLevelRank(
  level: LevelDefinition,
  result: LevelResultRecord | null,
): LevelRank {
  if (!result || result.lastCompletedAt === null) {
    return 'unranked';
  }

  const targets = resolveLevelRankingTargets(level);
  const bestTimeMs = result.bestTimeMs;
  const bestDeaths = result.bestDeaths;
  const bestLivesRemaining = result.bestLivesRemaining;

  if (
    bestTimeMs !== null
    && bestDeaths !== null
    && bestLivesRemaining !== null
    && bestTimeMs <= targets.goldTimeMs
    && bestDeaths <= targets.goldMaxDeaths
    && bestLivesRemaining >= targets.goldMinLivesRemaining
  ) {
    return 'gold';
  }

  if (
    bestTimeMs !== null
    && bestDeaths !== null
    && bestLivesRemaining !== null
    && bestTimeMs <= targets.silverTimeMs
    && bestDeaths <= targets.silverMaxDeaths
    && bestLivesRemaining >= targets.silverMinLivesRemaining
  ) {
    return 'silver';
  }

  return 'bronze';
}

export function summarizeLevelRanks(
  levels: readonly LevelDefinition[],
  getLevelResult: (levelId: string) => LevelResultRecord | null,
): LevelRankSummary {
  const summary: LevelRankSummary = {
    gold: 0,
    silver: 0,
    bronze: 0,
    unranked: 0,
    chapterRank: 'in-progress',
  };

  if (levels.length === 0) {
    return summary;
  }

  levels.forEach((level) => {
    const rank = getLevelRank(level, getLevelResult(level.id));
    summary[rank] += 1;
  });

  if (summary.gold === levels.length) {
    summary.chapterRank = 'gold';
  } else if (summary.gold + summary.silver === levels.length) {
    summary.chapterRank = 'silver';
  } else if (summary.gold + summary.silver + summary.bronze === levels.length) {
    summary.chapterRank = 'bronze';
  }

  return summary;
}

export function formatLevelRank(rank: LevelRank): string {
  switch (rank) {
    case 'gold':
      return 'Gold';
    case 'silver':
      return 'Silver';
    case 'bronze':
      return 'Clear';
    default:
      return 'Unranked';
  }
}

export function formatChapterRank(rank: ChapterRank): string {
  switch (rank) {
    case 'gold':
      return 'Gold Chapter';
    case 'silver':
      return 'Silver Chapter';
    case 'bronze':
      return 'Clear Chapter';
    default:
      return 'In Progress';
  }
}

export function getLevelRankBadge(rank: LevelRank): string {
  switch (rank) {
    case 'gold':
      return 'G';
    case 'silver':
      return 'S';
    case 'bronze':
      return 'C';
    default:
      return '--';
  }
}

export function getLevelRankColor(rank: LevelRank): string {
  switch (rank) {
    case 'gold':
      return '#d9b772';
    case 'silver':
      return '#c5d2df';
    case 'bronze':
      return '#c79b6b';
    default:
      return '#7f756b';
  }
}

export function describeLevelRankTargets(level: LevelDefinition): string {
  const targets = resolveLevelRankingTargets(level);

  return [
    `Gold <= ${formatElapsed(targets.goldTimeMs)}, ${formatFallsLabel(targets.goldMaxDeaths)}, ${targets.goldMinLivesRemaining}+ lives`,
    `Silver <= ${formatElapsed(targets.silverTimeMs)}, ${formatFallsLabel(targets.silverMaxDeaths)}, ${targets.silverMinLivesRemaining}+ lives`,
  ].join('  |  ');
}

function formatElapsed(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function formatFallsLabel(value: number): string {
  return `${value} ${value === 1 ? 'fall' : 'falls'}`;
}
