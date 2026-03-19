import type { LevelDefinition } from '../types/level';

export interface DiscoveryProgress {
  found: number;
  total: number;
}

export interface LevelDiscoveryProgress {
  collectibles: DiscoveryProgress;
  secrets: DiscoveryProgress;
}

export function createCollectibleProgressId(levelId: string, collectibleId: string): string {
  return `${levelId}:collectible:${collectibleId}`;
}

export function createSecretProgressId(levelId: string, secretId: string): string {
  return `${levelId}:secret:${secretId}`;
}

export function getLevelDiscoveryProgress(
  level: LevelDefinition,
  collectibleIds: readonly string[],
  secretIds: readonly string[],
): LevelDiscoveryProgress {
  const collectibleSet = new Set(collectibleIds);
  const secretSet = new Set(secretIds);

  return {
    collectibles: {
      total: level.collectibles.length,
      found: level.collectibles.filter((item) =>
        collectibleSet.has(createCollectibleProgressId(level.id, item.id)),
      ).length,
    },
    secrets: {
      total: level.secrets.length,
      found: level.secrets.filter((item) =>
        secretSet.has(createSecretProgressId(level.id, item.id)),
      ).length,
    },
  };
}

export function getChapterDiscoveryProgress(
  levels: readonly LevelDefinition[],
  collectibleIds: readonly string[],
  secretIds: readonly string[],
): LevelDiscoveryProgress {
  return levels.reduce<LevelDiscoveryProgress>(
    (summary, level) => {
      const progress = getLevelDiscoveryProgress(level, collectibleIds, secretIds);

      summary.collectibles.found += progress.collectibles.found;
      summary.collectibles.total += progress.collectibles.total;
      summary.secrets.found += progress.secrets.found;
      summary.secrets.total += progress.secrets.total;
      return summary;
    },
    {
      collectibles: { found: 0, total: 0 },
      secrets: { found: 0, total: 0 },
    },
  );
}

export function formatDiscoveryLabel(progress: DiscoveryProgress, noun: string): string {
  return `${progress.found}/${progress.total} ${noun}`;
}
