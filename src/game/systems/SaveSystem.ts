export interface SaveData {
  unlockedLevel: number;
  completedLevelIds: string[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

const STORAGE_KEY = 'justplay-progress-v1';

function createDefaultData(totalLevels: number): SaveData {
  return {
    unlockedLevel: Math.min(1, Math.max(1, totalLevels)),
    completedLevelIds: [],
  };
}

function clampLevel(value: number, totalLevels: number): number {
  const safeTotalLevels = Math.max(1, totalLevels);
  const normalized = Number.isFinite(value) ? Math.trunc(value) : 1;
  return Math.min(Math.max(1, normalized), safeTotalLevels);
}

function normalizeSaveData(raw: unknown, totalLevels: number): SaveData {
  const fallback = createDefaultData(totalLevels);

  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const candidate = raw as Partial<SaveData>;

  return {
    unlockedLevel: clampLevel(candidate.unlockedLevel ?? 1, totalLevels),
    completedLevelIds: Array.isArray(candidate.completedLevelIds)
      ? [...new Set(candidate.completedLevelIds.filter((value): value is string => typeof value === 'string'))]
      : [],
  };
}

export class SaveSystem {
  constructor(
    private readonly storage: StorageLike | null,
    private readonly totalLevels: number,
    private readonly storageKey = STORAGE_KEY,
  ) {}

  read(): SaveData {
    if (!this.storage) {
      return createDefaultData(this.totalLevels);
    }

    const raw = this.storage.getItem(this.storageKey);

    if (!raw) {
      return createDefaultData(this.totalLevels);
    }

    try {
      return normalizeSaveData(JSON.parse(raw), this.totalLevels);
    } catch {
      return createDefaultData(this.totalLevels);
    }
  }

  write(data: SaveData): SaveData {
    const normalized = normalizeSaveData(data, this.totalLevels);

    if (this.storage) {
      this.storage.setItem(this.storageKey, JSON.stringify(normalized));
    }

    return normalized;
  }

  markLevelComplete(levelId: string, levelIndex: number): SaveData {
    const current = this.read();
    const completedLevelIds = [...new Set([...current.completedLevelIds, levelId])];
    const nextUnlockedLevel = clampLevel(Math.max(current.unlockedLevel, levelIndex + 1), this.totalLevels);

    return this.write({
      unlockedLevel: nextUnlockedLevel,
      completedLevelIds,
    });
  }

  isUnlocked(levelIndex: number): boolean {
    return levelIndex <= this.read().unlockedLevel;
  }

  reset(): SaveData {
    if (this.storage?.removeItem) {
      this.storage.removeItem(this.storageKey);
    }

    return this.write(createDefaultData(this.totalLevels));
  }
}

export function createBrowserSaveSystem(totalLevels: number): SaveSystem {
  const storage = typeof window === 'undefined' ? null : window.localStorage;
  return new SaveSystem(storage, totalLevels);
}
