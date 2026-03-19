import type { LevelDefinition } from '../types/level';
import { KEYS_CHAPTER_1_LEVELS } from './keysChapter1Authoring';
import { KEYS_CHAPTER_2_LEVELS } from './keysChapter2Authoring';
import { KEYS_CHAPTER_3_LEVELS } from './keysChapter3Authoring';

export const LEVEL_DEFINITIONS: LevelDefinition[] = [
  ...KEYS_CHAPTER_1_LEVELS,
  ...KEYS_CHAPTER_2_LEVELS,
  ...KEYS_CHAPTER_3_LEVELS,
];
