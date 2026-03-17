import { describe, expect, it } from 'vitest';

import { SaveSystem, type StorageLike } from './SaveSystem';

class MemoryStorage implements StorageLike {
  private readonly data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

describe('SaveSystem', () => {
  it('unlocks the next level and deduplicates completed rooms', () => {
    const storage = new MemoryStorage();
    const saveSystem = new SaveSystem(storage, 6);

    saveSystem.markLevelComplete('grim-porch', 1);
    saveSystem.markLevelComplete('grim-porch', 1);

    expect(saveSystem.read()).toEqual({
      unlockedLevel: 2,
      completedLevelIds: ['grim-porch'],
    });
  });

  it('sanitizes malformed stored progress', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      'justplay-progress-v1',
      JSON.stringify({
        unlockedLevel: 99,
        completedLevelIds: ['bell-switch', 42, 'bell-switch'],
      }),
    );

    const saveSystem = new SaveSystem(storage, 6);

    expect(saveSystem.read()).toEqual({
      unlockedLevel: 6,
      completedLevelIds: ['bell-switch'],
    });
  });
});
