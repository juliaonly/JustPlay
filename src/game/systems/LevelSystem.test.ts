import { describe, expect, it } from 'vitest';

import type { LevelDefinition } from '../types/level';
import { LevelSystem } from './LevelSystem';
import { SaveSystem, type StorageLike } from './SaveSystem';

class MemoryStorage implements StorageLike {
  private readonly data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

const levels: LevelDefinition[] = [
  {
    id: 'one',
    index: 1,
    name: 'One',
    hint: 'Hint',
    world: { width: 1280, height: 720 },
    backgroundColor: '#000000',
    spawn: { x: 0, y: 0 },
    platforms: [],
    hazards: [],
    switches: [],
    doors: [],
    keys: [],
    checkpoints: [],
    collectibles: [],
    secrets: [],
    boxes: [],
    exit: { x: 0, y: 0, width: 0, height: 0 },
  },
  {
    id: 'two',
    index: 2,
    name: 'Two',
    hint: 'Hint',
    world: { width: 1280, height: 720 },
    backgroundColor: '#000000',
    spawn: { x: 0, y: 0 },
    platforms: [],
    hazards: [],
    switches: [],
    doors: [],
    keys: [],
    checkpoints: [],
    collectibles: [],
    secrets: [],
    boxes: [],
    exit: { x: 0, y: 0, width: 0, height: 0 },
  },
  {
    id: 'three',
    index: 3,
    name: 'Three',
    hint: 'Hint',
    world: { width: 1280, height: 720 },
    backgroundColor: '#000000',
    spawn: { x: 0, y: 0 },
    platforms: [],
    hazards: [],
    switches: [],
    doors: [],
    keys: [],
    checkpoints: [],
    collectibles: [],
    secrets: [],
    boxes: [],
    exit: { x: 0, y: 0, width: 0, height: 0 },
  },
];

describe('LevelSystem', () => {
  it('tracks unlock progression through completed levels', () => {
    const saveSystem = new SaveSystem(new MemoryStorage(), levels.length);
    const levelSystem = new LevelSystem(levels, saveSystem);

    expect(levelSystem.isUnlocked(1)).toBe(true);
    expect(levelSystem.isUnlocked(2)).toBe(false);
    expect(levelSystem.getHighestUnlockedPlayable()).toBe(1);

    levelSystem.completeLevel(1);

    expect(levelSystem.isUnlocked(2)).toBe(true);
    expect(levelSystem.getUnlockedLevel()).toBe(2);
    expect(levelSystem.getNextLevelIndex(3)).toBeNull();
  });
});
