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

  it('stores best time, best deaths, best lives and last completion metadata per level', () => {
    const storage = new MemoryStorage();
    const saveSystem = new SaveSystem(storage, 6);

    saveSystem.markLevelComplete('grim-porch', 1, {
      elapsedMs: 48000,
      deaths: 3,
      livesRemaining: 2,
      completedAt: '2026-03-17T00:00:00.000Z',
    });

    saveSystem.markLevelComplete('grim-porch', 1, {
      elapsedMs: 42000,
      deaths: 4,
      livesRemaining: 4,
      completedAt: '2026-03-18T00:00:00.000Z',
    });

    expect(saveSystem.getLevelResult('grim-porch')).toEqual({
      bestTimeMs: 42000,
      bestDeaths: 3,
      bestLivesRemaining: 4,
      lastCompletedAt: '2026-03-18T00:00:00.000Z',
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

  it('deduplicates collectible and secret discoveries inside the shared Keys progress', () => {
    const storage = new MemoryStorage();
    const saveSystem = new SaveSystem(storage, 6);

    saveSystem.markCollectibleFound('grim-porch:collectible:lantern-relic');
    saveSystem.markCollectibleFound('grim-porch:collectible:lantern-relic');
    saveSystem.markSecretFound('grim-porch:secret:chimney-gap');
    saveSystem.markSecretFound('grim-porch:secret:chimney-gap');

    expect(saveSystem.getCollectibleIds()).toEqual(['grim-porch:collectible:lantern-relic']);
    expect(saveSystem.getSecretIds()).toEqual(['grim-porch:secret:chimney-gap']);
  });
});
