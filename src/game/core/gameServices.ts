import { LEVEL_DEFINITIONS } from '../levels/levelDefinitions';
import { LevelSystem } from '../systems/LevelSystem';
import { createBrowserSaveSystem } from '../systems/SaveSystem';

export const TOTAL_LEVELS = LEVEL_DEFINITIONS.length;

export const saveSystem = createBrowserSaveSystem(TOTAL_LEVELS);
export const levelSystem = new LevelSystem(LEVEL_DEFINITIONS, saveSystem);
