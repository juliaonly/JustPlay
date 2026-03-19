import { LEVEL_DEFINITIONS } from '../levels/levelDefinitions';
import { LevelSystem } from '../systems/LevelSystem';
import { SaveSystem } from '../systems/SaveSystem';
import { AchievementsStore } from './AchievementsStore';
import { JUSTPLAY_ASSET_MANIFEST } from './AssetManifest';
import { CodexStore } from './CodexStore';
import { createBrowserProfileSaveSystem } from './ProfileSaveSystem';
import { SettingsStore } from './SettingsStore';
import { StatsStore } from './StatsStore';

export const TOTAL_LEVELS = LEVEL_DEFINITIONS.length;

export const profileSaveSystem = createBrowserProfileSaveSystem(TOTAL_LEVELS);
export const settingsStore = new SettingsStore(profileSaveSystem);
export const codexStore = new CodexStore(profileSaveSystem);
export const achievementsStore = new AchievementsStore(profileSaveSystem);
export const statsStore = new StatsStore(profileSaveSystem);
export const assetManifest = JUSTPLAY_ASSET_MANIFEST;
export const saveSystem = new SaveSystem(profileSaveSystem, TOTAL_LEVELS);
export const levelSystem = new LevelSystem(LEVEL_DEFINITIONS, saveSystem);

export const gameServices = {
  achievements: achievementsStore,
  assets: assetManifest,
  codex: codexStore,
  levels: levelSystem,
  profiles: profileSaveSystem,
  saves: saveSystem,
  settings: settingsStore,
  stats: statsStore,
} as const;
