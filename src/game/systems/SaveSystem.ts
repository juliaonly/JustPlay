import {
  LEGACY_PROGRESS_STORAGE_KEY,
  type ProfileSaveSystem,
  ProfileSaveSystem as SharedProfileSaveSystem,
  type StorageLike,
} from '../core/ProfileSaveSystem';

export type { StorageLike } from '../core/ProfileSaveSystem';

export interface SaveData {
  unlockedLevel: number;
  completedLevelIds: string[];
}

export interface LevelCompletionRecordInput {
  elapsedMs?: number;
  deaths?: number;
  livesRemaining?: number;
  completedAt?: string;
}

export interface LevelResultRecord {
  bestTimeMs: number | null;
  bestDeaths: number | null;
  bestLivesRemaining: number | null;
  lastCompletedAt: string | null;
}

const STORAGE_KEY = LEGACY_PROGRESS_STORAGE_KEY;

function normalizeSaveData(unlockedLevel: number, completedLevelIds: string[]): SaveData {
  return {
    unlockedLevel,
    completedLevelIds,
  };
}

function sanitizeMetric(value: number | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : null;
}

export class SaveSystem {
  private readonly profileSaveSystem: ProfileSaveSystem;

  constructor(source: StorageLike | null | ProfileSaveSystem, totalLevels: number, storageKey = STORAGE_KEY) {
    this.profileSaveSystem =
      source instanceof SharedProfileSaveSystem
        ? source
        : new SharedProfileSaveSystem(source, {
            totalLevels,
            legacyProgressKey: storageKey,
          });
  }

  read(): SaveData {
    const progress = this.profileSaveSystem.getActiveProfile().keys;
    return normalizeSaveData(progress.unlockedLevel, progress.completedLevelIds);
  }

  getCollectibleIds(): string[] {
    return [...this.profileSaveSystem.getActiveProfile().keys.collectibleIds];
  }

  getSecretIds(): string[] {
    return [...this.profileSaveSystem.getActiveProfile().keys.secretIds];
  }

  write(data: SaveData): SaveData {
    const progress = this.profileSaveSystem.updateKeysProgress((current) => ({
      ...current,
      unlockedLevel: data.unlockedLevel,
      completedLevelIds: [...new Set(data.completedLevelIds)],
    }));

    return normalizeSaveData(progress.unlockedLevel, progress.completedLevelIds);
  }

  getLevelResult(levelId: string): LevelResultRecord | null {
    const progress = this.profileSaveSystem.getActiveProfile().keys;
    const bestTimeMs = progress.bestTimesByLevelId[levelId];
    const bestDeaths = progress.deathCountsByLevelId[levelId];
    const bestLivesRemaining = progress.bestLivesRemainingByLevelId[levelId];
    const lastCompletedAt = progress.lastCompletedAtByLevelId[levelId] ?? null;

    if (
      bestTimeMs === undefined
      && bestDeaths === undefined
      && bestLivesRemaining === undefined
      && lastCompletedAt === null
    ) {
      return null;
    }

    return {
      bestTimeMs: bestTimeMs ?? null,
      bestDeaths: bestDeaths ?? null,
      bestLivesRemaining: bestLivesRemaining ?? null,
      lastCompletedAt,
    };
  }

  markLevelComplete(
    levelId: string,
    levelIndex: number,
    result: LevelCompletionRecordInput = {},
  ): SaveData {
    const elapsedMs = sanitizeMetric(result.elapsedMs);
    const deaths = sanitizeMetric(result.deaths);
    const livesRemaining = sanitizeMetric(result.livesRemaining);
    const completedAt = result.completedAt ?? new Date().toISOString();

    const progress = this.profileSaveSystem.updateKeysProgress((current) => {
      const nextProgress = {
        ...current,
        unlockedLevel: Math.max(current.unlockedLevel, levelIndex + 1),
        completedLevelIds: [...new Set([...current.completedLevelIds, levelId])],
      };

      if (elapsedMs !== null) {
        const currentBestTime = nextProgress.bestTimesByLevelId[levelId];

        if (currentBestTime === undefined || elapsedMs < currentBestTime) {
          nextProgress.bestTimesByLevelId[levelId] = elapsedMs;
        }
      }

      if (deaths !== null) {
        const currentBestDeaths = nextProgress.deathCountsByLevelId[levelId];

        if (currentBestDeaths === undefined || deaths < currentBestDeaths) {
          nextProgress.deathCountsByLevelId[levelId] = deaths;
        }
      }

      if (livesRemaining !== null) {
        nextProgress.bestLivesRemainingByLevelId[levelId] = Math.max(
          nextProgress.bestLivesRemainingByLevelId[levelId] ?? 0,
          livesRemaining,
        );
      }

      nextProgress.lastCompletedAtByLevelId[levelId] = completedAt;
      return nextProgress;
    });

    return normalizeSaveData(progress.unlockedLevel, progress.completedLevelIds);
  }

  isUnlocked(levelIndex: number): boolean {
    return levelIndex <= this.read().unlockedLevel;
  }

  markCollectibleFound(collectibleId: string): string[] {
    return this.profileSaveSystem.updateKeysProgress((current) => ({
      ...current,
      collectibleIds: [...new Set([...current.collectibleIds, collectibleId])],
    })).collectibleIds;
  }

  markSecretFound(secretId: string): string[] {
    return this.profileSaveSystem.updateKeysProgress((current) => ({
      ...current,
      secretIds: [...new Set([...current.secretIds, secretId])],
    })).secretIds;
  }

  reset(): SaveData {
    const progress = this.profileSaveSystem.resetKeysProgress();
    return normalizeSaveData(progress.unlockedLevel, progress.completedLevelIds);
  }
}

export function createBrowserSaveSystem(totalLevels: number): SaveSystem {
  const storage = typeof window === 'undefined' ? null : window.localStorage;
  return new SaveSystem(storage, totalLevels);
}
