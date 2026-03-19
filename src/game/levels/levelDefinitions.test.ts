import { describe, expect, it } from 'vitest';

import { LevelSystem } from '../systems/LevelSystem';
import { SaveSystem, type StorageLike } from '../systems/SaveSystem';
import { LEVEL_DEFINITIONS } from './levelDefinitions';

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

describe('LEVEL_DEFINITIONS', () => {
  it('keeps stages 1-12 on authored tilemaps', () => {
    expect(LEVEL_DEFINITIONS).toHaveLength(12);
    expect(LEVEL_DEFINITIONS.every((level) => level.authoring === 'tiled')).toBe(true);
    expect(LEVEL_DEFINITIONS.map((level) => level.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('keeps authored discovery content available across all three chapters', () => {
    expect(LEVEL_DEFINITIONS.map((level) => ({
      id: level.id,
      collectibles: level.collectibles.length,
      secrets: level.secrets.length,
    }))).toEqual([
      { id: 'grim-porch', collectibles: 1, secrets: 1 },
      { id: 'spiked-hall', collectibles: 1, secrets: 1 },
      { id: 'bell-switch', collectibles: 1, secrets: 1 },
      { id: 'attic-lift', collectibles: 1, secrets: 1 },
      { id: 'ash-checkpoint', collectibles: 1, secrets: 1 },
      { id: 'grim-combo', collectibles: 1, secrets: 1 },
      { id: 'lantern-fork', collectibles: 1, secrets: 1 },
      { id: 'coffin-relay', collectibles: 1, secrets: 1 },
      { id: 'twin-bells', collectibles: 1, secrets: 1 },
      { id: 'widows-keys', collectibles: 1, secrets: 1 },
      { id: 'wakekeeper', collectibles: 1, secrets: 1 },
      { id: 'last-wake', collectibles: 1, secrets: 1 },
    ]);
  });

  it('preserves the unlock cadence while consuming the fully authored catalog', () => {
    const saveSystem = new SaveSystem(new MemoryStorage(), LEVEL_DEFINITIONS.length);
    const levelSystem = new LevelSystem(LEVEL_DEFINITIONS, saveSystem);

    expect(levelSystem.isUnlocked(1)).toBe(true);
    expect(levelSystem.isUnlocked(2)).toBe(false);

    levelSystem.completeLevel(1, {
      elapsedMs: 60000,
      deaths: 1,
      livesRemaining: 4,
      completedAt: '2026-03-17T00:00:00.000Z',
    });

    expect(levelSystem.getUnlockedLevel()).toBe(2);
    expect(levelSystem.getLevel(1).id).toBe('grim-porch');
    expect(levelSystem.getLevel(5).id).toBe('ash-checkpoint');
    expect(levelSystem.getLevel(5).authoring).toBe('tiled');
    expect(levelSystem.getLevel(9).id).toBe('twin-bells');
    expect(levelSystem.getLevel(12).authoring).toBe('tiled');
  });
});
