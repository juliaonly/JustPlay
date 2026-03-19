import type { LevelDefinition } from '../types/level';
import type { LevelCompletionRecordInput, SaveData } from './SaveSystem';
import { SaveSystem } from './SaveSystem';

export class LevelSystem {
  constructor(
    private readonly levels: LevelDefinition[],
    private readonly saveSystem: SaveSystem,
  ) {}

  getLevels(): readonly LevelDefinition[] {
    return this.levels;
  }

  getLevel(index: number): LevelDefinition {
    const level = this.levels[index - 1];

    if (!level) {
      throw new Error(`Level ${index} does not exist.`);
    }

    return level;
  }

  getTotalLevels(): number {
    return this.levels.length;
  }

  isUnlocked(levelIndex: number): boolean {
    return this.saveSystem.isUnlocked(levelIndex);
  }

  getUnlockedLevel(): number {
    return this.saveSystem.read().unlockedLevel;
  }

  getCompletedLevelCount(): number {
    return this.saveSystem.read().completedLevelIds.length;
  }

  getHighestUnlockedPlayable(): number {
    return Math.min(this.getUnlockedLevel(), this.getTotalLevels());
  }

  completeLevel(levelIndex: number, result: LevelCompletionRecordInput = {}): SaveData {
    const level = this.getLevel(levelIndex);
    return this.saveSystem.markLevelComplete(level.id, levelIndex, result);
  }

  getNextLevelIndex(levelIndex: number): number | null {
    return levelIndex < this.getTotalLevels() ? levelIndex + 1 : null;
  }
}
