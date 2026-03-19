import type { AdventureAttributes, AdventureClassId } from '../adventure/types';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export type DifficultyPreset = 'story' | 'standard' | 'hard';
export type CodexCategory = 'platform' | 'keys' | 'adventure' | 'lore';
export type ProfileSlotId = 'slot-1' | 'slot-2' | 'slot-3';
export type AdventureRunStatus = 'idle' | 'active' | 'cleared';

export interface PlatformSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  audioMuted: boolean;
  reduceScreenShake: boolean;
  keyboardPrompts: boolean;
  highContrastHud: boolean;
  difficultyPreset: DifficultyPreset;
}

export interface KeysCampaignSave {
  unlockedLevel: number;
  completedLevelIds: string[];
  collectibleIds: string[];
  secretIds: string[];
  selectedDifficulty: DifficultyPreset;
  bestTimesByLevelId: Record<string, number>;
  deathCountsByLevelId: Record<string, number>;
  bestLivesRemainingByLevelId: Record<string, number>;
  lastCompletedAtByLevelId: Record<string, string>;
}

export interface AdventureCampaignSave {
  status: AdventureRunStatus;
  classId: AdventureClassId | null;
  areaId: string;
  resumePointId: string | null;
  level: number;
  experience: number;
  experienceToNext: number;
  attributePoints: number;
  attributes: AdventureAttributes;
  life: number;
  mana: number;
  unlockedAreaIds: string[];
  inventoryItemIds: string[];
  defeatedBossIds: string[];
  defeatedEnemyIds: string[];
  usedInteractableIds: string[];
  objectiveId: string | null;
  weaponName: string | null;
  attackBonus: number;
  skillBonus: number;
  lifeBonus: number;
  manaBonus: number;
  lastStartedAt: string | null;
  lastSavedAt: string | null;
  lastClearedAt: string | null;
}

export interface PlatformCodexEntry {
  id: string;
  title: string;
  category: CodexCategory;
  excerpt: string;
  discoveredAt: string;
}

export interface PlatformAchievement {
  id: string;
  title: string;
  description: string;
  unlockedAt: string | null;
  progress: number;
  goal: number;
}

export interface PlatformStats {
  platform: {
    bootCount: number;
    sceneVisits: Record<string, number>;
  };
  keys: {
    totalDeaths: number;
    totalRetries: number;
    failedRuns: number;
    completedRuns: number;
    completedLevelIds: string[];
    bestLivesRemaining: number;
    bestDeathsByLevelId: Record<string, number>;
  };
  adventure: {
    totalDeaths: number;
    runsStarted: number;
    defeatedBossIds: string[];
  };
}

export interface PlatformProfile {
  id: ProfileSlotId;
  label: string;
  createdAt: string;
  updatedAt: string;
  lastPlayedAt: string | null;
  keys: KeysCampaignSave;
  adventure: AdventureCampaignSave;
  codexEntries: Record<string, PlatformCodexEntry>;
  achievements: Record<string, PlatformAchievement>;
  stats: PlatformStats;
}

export interface PlatformSaveSnapshot {
  version: number;
  activeProfileId: ProfileSlotId;
  settings: PlatformSettings;
  profiles: Record<ProfileSlotId, PlatformProfile>;
}

interface ProfileSaveSystemOptions {
  totalLevels: number;
  storageKey?: string;
  legacyProgressKey?: string;
  legacyAudioKey?: string;
  now?: () => string;
}

interface LegacyProgressSave {
  unlockedLevel: number;
  completedLevelIds: string[];
}

const PROFILE_IDS: readonly ProfileSlotId[] = ['slot-1', 'slot-2', 'slot-3'];
const PROFILE_LABELS: Record<ProfileSlotId, string> = {
  'slot-1': 'Profile I',
  'slot-2': 'Profile II',
  'slot-3': 'Profile III',
};
const PROFILE_LABEL_LIMIT = 26;

export const PLATFORM_SAVE_VERSION = 2;
export const PLATFORM_STORAGE_KEY = 'justplay-platform-v2';
export const LEGACY_PROGRESS_STORAGE_KEY = 'justplay-progress-v1';
export const LEGACY_AUDIO_STORAGE_KEY = 'justplay-audio-enabled-v1';

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asInteger(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback;
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function clampUnit(value: unknown, fallback: number): number {
  const candidate = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.round(clampNumber(candidate, 0, 1) * 100) / 100;
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return [...new Set(value.filter((candidate): candidate is string => typeof candidate === 'string'))];
}

function sanitizeNumberRecord(value: unknown, min = 0): Record<string, number> {
  const record = asRecord(value);

  if (!record) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(record)
      .filter(([, entryValue]) => typeof entryValue === 'number' && Number.isFinite(entryValue))
      .map(([key, entryValue]) => [key, Math.max(min, Math.trunc(entryValue as number))]),
  );
}

function sanitizeStringRecord(value: unknown): Record<string, string> {
  const record = asRecord(value);

  if (!record) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(record)
      .filter(([, entryValue]) => typeof entryValue === 'string' && entryValue.trim().length > 0)
      .map(([key, entryValue]) => [key, String(entryValue)]),
  );
}

function createEmptyAdventureAttributes(): AdventureAttributes {
  return {
    strength: 0,
    dexterity: 0,
    intelligence: 0,
    vitality: 0,
  };
}

function normalizeAdventureAttributes(raw: unknown): AdventureAttributes {
  const candidate = asRecord(raw);

  return {
    strength: Math.max(0, asInteger(candidate?.strength, 0)),
    dexterity: Math.max(0, asInteger(candidate?.dexterity, 0)),
    intelligence: Math.max(0, asInteger(candidate?.intelligence, 0)),
    vitality: Math.max(0, asInteger(candidate?.vitality, 0)),
  };
}

function isDifficultyPreset(value: unknown): value is DifficultyPreset {
  return value === 'story' || value === 'standard' || value === 'hard';
}

function isCodexCategory(value: unknown): value is CodexCategory {
  return value === 'platform' || value === 'keys' || value === 'adventure' || value === 'lore';
}

function isProfileSlotId(value: unknown): value is ProfileSlotId {
  return value === 'slot-1' || value === 'slot-2' || value === 'slot-3';
}

function isAdventureClassId(value: unknown): value is AdventureClassId {
  return value === 'warrior' || value === 'sorcerer';
}

function isAdventureRunStatus(value: unknown): value is AdventureRunStatus {
  return value === 'idle' || value === 'active' || value === 'cleared';
}

function clampLevel(value: number, totalLevels: number): number {
  const safeTotalLevels = Math.max(1, totalLevels);
  return clampNumber(value, 1, safeTotalLevels);
}

export function getDefaultProfileLabel(profileId: ProfileSlotId): string {
  return PROFILE_LABELS[profileId];
}

function normalizeProfileLabel(profileId: ProfileSlotId, value: unknown): string {
  if (typeof value !== 'string') {
    return getDefaultProfileLabel(profileId);
  }

  const collapsed = value.trim().replace(/\s+/g, ' ');

  return collapsed.length > 0
    ? collapsed.slice(0, PROFILE_LABEL_LIMIT)
    : getDefaultProfileLabel(profileId);
}

function createDefaultSettings(): PlatformSettings {
  return {
    masterVolume: 1,
    musicVolume: 0.7,
    sfxVolume: 0.85,
    audioMuted: false,
    reduceScreenShake: false,
    keyboardPrompts: true,
    highContrastHud: false,
    difficultyPreset: 'standard',
  };
}

function createDefaultKeysProgress(totalLevels: number): KeysCampaignSave {
  return {
    unlockedLevel: clampLevel(1, totalLevels),
    completedLevelIds: [],
    collectibleIds: [],
    secretIds: [],
    selectedDifficulty: 'standard',
    bestTimesByLevelId: {},
    deathCountsByLevelId: {},
    bestLivesRemainingByLevelId: {},
    lastCompletedAtByLevelId: {},
  };
}

function createDefaultAdventureProgress(): AdventureCampaignSave {
  return {
    status: 'idle',
    classId: null,
    areaId: 'cemetery-outskirts',
    resumePointId: null,
    level: 1,
    experience: 0,
    experienceToNext: 60,
    attributePoints: 0,
    attributes: createEmptyAdventureAttributes(),
    life: 0,
    mana: 0,
    unlockedAreaIds: ['cemetery-outskirts'],
    inventoryItemIds: [],
    defeatedBossIds: [],
    defeatedEnemyIds: [],
    usedInteractableIds: [],
    objectiveId: null,
    weaponName: null,
    attackBonus: 0,
    skillBonus: 0,
    lifeBonus: 0,
    manaBonus: 0,
    lastStartedAt: null,
    lastSavedAt: null,
    lastClearedAt: null,
  };
}

function createDefaultStats(): PlatformStats {
  return {
    platform: {
      bootCount: 0,
      sceneVisits: {},
    },
    keys: {
      totalDeaths: 0,
      totalRetries: 0,
      failedRuns: 0,
      completedRuns: 0,
      completedLevelIds: [],
      bestLivesRemaining: 0,
      bestDeathsByLevelId: {},
    },
    adventure: {
      totalDeaths: 0,
      runsStarted: 0,
      defeatedBossIds: [],
    },
  };
}

function createDefaultProfile(
  profileId: ProfileSlotId,
  totalLevels: number,
  timestamp: string,
): PlatformProfile {
  return {
    id: profileId,
    label: getDefaultProfileLabel(profileId),
    createdAt: timestamp,
    updatedAt: timestamp,
    lastPlayedAt: null,
    keys: createDefaultKeysProgress(totalLevels),
    adventure: createDefaultAdventureProgress(),
    codexEntries: {},
    achievements: {},
    stats: createDefaultStats(),
  };
}

function createDefaultPlatformSnapshot(totalLevels: number, now: () => string): PlatformSaveSnapshot {
  const timestamp = now();

  return {
    version: PLATFORM_SAVE_VERSION,
    activeProfileId: 'slot-1',
    settings: createDefaultSettings(),
    profiles: {
      'slot-1': createDefaultProfile('slot-1', totalLevels, timestamp),
      'slot-2': createDefaultProfile('slot-2', totalLevels, timestamp),
      'slot-3': createDefaultProfile('slot-3', totalLevels, timestamp),
    },
  };
}

function normalizeSettings(raw: unknown): PlatformSettings {
  const candidate = asRecord(raw);

  return {
    masterVolume: clampUnit(candidate?.masterVolume, 1),
    musicVolume: clampUnit(candidate?.musicVolume, 0.7),
    sfxVolume: clampUnit(candidate?.sfxVolume, 0.85),
    audioMuted: asBoolean(candidate?.audioMuted, false),
    reduceScreenShake: asBoolean(candidate?.reduceScreenShake, false),
    keyboardPrompts: asBoolean(candidate?.keyboardPrompts, true),
    highContrastHud: asBoolean(candidate?.highContrastHud, false),
    difficultyPreset: isDifficultyPreset(candidate?.difficultyPreset)
      ? candidate.difficultyPreset
      : 'standard',
  };
}

function normalizeKeysProgress(raw: unknown, totalLevels: number): KeysCampaignSave {
  const candidate = asRecord(raw);

  return {
    unlockedLevel: clampLevel(asInteger(candidate?.unlockedLevel, 1), totalLevels),
    completedLevelIds: sanitizeStringArray(candidate?.completedLevelIds),
    collectibleIds: sanitizeStringArray(candidate?.collectibleIds),
    secretIds: sanitizeStringArray(candidate?.secretIds),
    selectedDifficulty: isDifficultyPreset(candidate?.selectedDifficulty)
      ? candidate.selectedDifficulty
      : 'standard',
    bestTimesByLevelId: sanitizeNumberRecord(candidate?.bestTimesByLevelId),
    deathCountsByLevelId: sanitizeNumberRecord(candidate?.deathCountsByLevelId),
    bestLivesRemainingByLevelId: sanitizeNumberRecord(candidate?.bestLivesRemainingByLevelId),
    lastCompletedAtByLevelId: sanitizeStringRecord(candidate?.lastCompletedAtByLevelId),
  };
}

function normalizeAdventureProgress(raw: unknown): AdventureCampaignSave {
  const candidate = asRecord(raw);

  return {
    status: isAdventureRunStatus(candidate?.status) ? candidate.status : 'idle',
    classId: isAdventureClassId(candidate?.classId) ? candidate.classId : null,
    areaId: asString(candidate?.areaId) ?? 'cemetery-outskirts',
    resumePointId: asString(candidate?.resumePointId),
    level: Math.max(1, asInteger(candidate?.level, 1)),
    experience: Math.max(0, asInteger(candidate?.experience, 0)),
    experienceToNext: Math.max(1, asInteger(candidate?.experienceToNext, 60)),
    attributePoints: Math.max(0, asInteger(candidate?.attributePoints, 0)),
    attributes: normalizeAdventureAttributes(candidate?.attributes),
    life: Math.max(0, asInteger(candidate?.life, 0)),
    mana: Math.max(0, asInteger(candidate?.mana, 0)),
    unlockedAreaIds: sanitizeStringArray(candidate?.unlockedAreaIds),
    inventoryItemIds: sanitizeStringArray(candidate?.inventoryItemIds),
    defeatedBossIds: sanitizeStringArray(candidate?.defeatedBossIds),
    defeatedEnemyIds: sanitizeStringArray(candidate?.defeatedEnemyIds),
    usedInteractableIds: sanitizeStringArray(candidate?.usedInteractableIds),
    objectiveId: asString(candidate?.objectiveId),
    weaponName: asString(candidate?.weaponName),
    attackBonus: Math.max(0, asInteger(candidate?.attackBonus, 0)),
    skillBonus: Math.max(0, asInteger(candidate?.skillBonus, 0)),
    lifeBonus: Math.max(0, asInteger(candidate?.lifeBonus, 0)),
    manaBonus: Math.max(0, asInteger(candidate?.manaBonus, 0)),
    lastStartedAt: asString(candidate?.lastStartedAt),
    lastSavedAt: asString(candidate?.lastSavedAt),
    lastClearedAt: asString(candidate?.lastClearedAt),
  };
}

function normalizeCodexEntries(raw: unknown): Record<string, PlatformCodexEntry> {
  const candidate = asRecord(raw);

  if (!candidate) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(candidate)
      .map(([entryId, entryValue]) => {
        const entry = asRecord(entryValue);

        if (!entry) {
          return null;
        }

        return [
          entryId,
          {
            id: asString(entry.id) ?? entryId,
            title: asString(entry.title) ?? entryId,
            category: isCodexCategory(entry.category) ? entry.category : 'lore',
            excerpt: asString(entry.excerpt) ?? '',
            discoveredAt: asString(entry.discoveredAt) ?? new Date(0).toISOString(),
          } satisfies PlatformCodexEntry,
        ] as const;
      })
      .filter((entry): entry is readonly [string, PlatformCodexEntry] => entry !== null),
  );
}

function normalizeAchievements(raw: unknown): Record<string, PlatformAchievement> {
  const candidate = asRecord(raw);

  if (!candidate) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(candidate)
      .map(([achievementId, achievementValue]) => {
        const entry = asRecord(achievementValue);

        if (!entry) {
          return null;
        }

        return [
          achievementId,
          {
            id: asString(entry.id) ?? achievementId,
            title: asString(entry.title) ?? achievementId,
            description: asString(entry.description) ?? '',
            unlockedAt: asString(entry.unlockedAt),
            progress: Math.max(0, asInteger(entry.progress, 0)),
            goal: Math.max(1, asInteger(entry.goal, 1)),
          } satisfies PlatformAchievement,
        ] as const;
      })
      .filter((entry): entry is readonly [string, PlatformAchievement] => entry !== null),
  );
}

function normalizeStats(raw: unknown): PlatformStats {
  const candidate = asRecord(raw);
  const platform = asRecord(candidate?.platform);
  const keys = asRecord(candidate?.keys);
  const adventure = asRecord(candidate?.adventure);

  return {
    platform: {
      bootCount: Math.max(0, asInteger(platform?.bootCount, 0)),
      sceneVisits: sanitizeNumberRecord(platform?.sceneVisits),
    },
    keys: {
      totalDeaths: Math.max(0, asInteger(keys?.totalDeaths, 0)),
      totalRetries: Math.max(0, asInteger(keys?.totalRetries, 0)),
      failedRuns: Math.max(0, asInteger(keys?.failedRuns, 0)),
      completedRuns: Math.max(0, asInteger(keys?.completedRuns, 0)),
      completedLevelIds: sanitizeStringArray(keys?.completedLevelIds),
      bestLivesRemaining: Math.max(0, asInteger(keys?.bestLivesRemaining, 0)),
      bestDeathsByLevelId: sanitizeNumberRecord(keys?.bestDeathsByLevelId),
    },
    adventure: {
      totalDeaths: Math.max(0, asInteger(adventure?.totalDeaths, 0)),
      runsStarted: Math.max(0, asInteger(adventure?.runsStarted, 0)),
      defeatedBossIds: sanitizeStringArray(adventure?.defeatedBossIds),
    },
  };
}

function normalizeProfile(
  profileId: ProfileSlotId,
  raw: unknown,
  totalLevels: number,
  now: () => string,
): PlatformProfile {
  const candidate = asRecord(raw);
  const timestamp = asString(candidate?.createdAt) ?? now();

  return {
    id: profileId,
    label: normalizeProfileLabel(profileId, candidate?.label),
    createdAt: timestamp,
    updatedAt: asString(candidate?.updatedAt) ?? timestamp,
    lastPlayedAt: asString(candidate?.lastPlayedAt),
    keys: normalizeKeysProgress(candidate?.keys, totalLevels),
    adventure: normalizeAdventureProgress(candidate?.adventure),
    codexEntries: normalizeCodexEntries(candidate?.codexEntries),
    achievements: normalizeAchievements(candidate?.achievements),
    stats: normalizeStats(candidate?.stats),
  };
}

function normalizePlatformSnapshot(
  raw: unknown,
  totalLevels: number,
  now: () => string,
): PlatformSaveSnapshot {
  const candidate = asRecord(raw);
  const profilesCandidate = asRecord(candidate?.profiles);
  const profiles = Object.fromEntries(
    PROFILE_IDS.map((profileId) => [
      profileId,
      normalizeProfile(profileId, profilesCandidate?.[profileId], totalLevels, now),
    ]),
  ) as Record<ProfileSlotId, PlatformProfile>;

  return {
    version: PLATFORM_SAVE_VERSION,
    activeProfileId: isProfileSlotId(candidate?.activeProfileId) ? candidate.activeProfileId : 'slot-1',
    settings: normalizeSettings(candidate?.settings),
    profiles,
  };
}

function parseLegacyProgress(raw: string | null, totalLevels: number): LegacyProgressSave | null {
  if (!raw) {
    return null;
  }

  try {
    const candidate = asRecord(JSON.parse(raw));

    if (!candidate) {
      return null;
    }

    return {
      unlockedLevel: clampLevel(asInteger(candidate.unlockedLevel, 1), totalLevels),
      completedLevelIds: sanitizeStringArray(candidate.completedLevelIds),
    };
  } catch {
    return null;
  }
}

function migrateLegacySnapshot(
  storage: StorageLike,
  totalLevels: number,
  now: () => string,
  legacyProgressKey: string,
  legacyAudioKey: string,
): PlatformSaveSnapshot | null {
  const legacyProgress = parseLegacyProgress(storage.getItem(legacyProgressKey), totalLevels);
  const legacyAudio = storage.getItem(legacyAudioKey);

  if (!legacyProgress && legacyAudio === null) {
    return null;
  }

  const snapshot = createDefaultPlatformSnapshot(totalLevels, now);
  snapshot.settings.audioMuted = legacyAudio === 'false';
  snapshot.profiles['slot-1'].keys.unlockedLevel = legacyProgress?.unlockedLevel ?? 1;
  snapshot.profiles['slot-1'].keys.completedLevelIds = legacyProgress?.completedLevelIds ?? [];
  snapshot.profiles['slot-1'].stats.keys.completedLevelIds = legacyProgress?.completedLevelIds ?? [];

  return snapshot;
}

function migratePlatformSnapshot(
  raw: unknown,
  totalLevels: number,
  now: () => string,
): PlatformSaveSnapshot | null {
  const candidate = asRecord(raw);

  if (!candidate) {
    return null;
  }

  const version = asInteger(candidate.version, 0);

  if (version === 1 || version === PLATFORM_SAVE_VERSION) {
    return normalizePlatformSnapshot(candidate, totalLevels, now);
  }

  return null;
}

export class ProfileSaveSystem {
  private readonly storageKey: string;
  private readonly legacyProgressKey: string;
  private readonly legacyAudioKey: string;
  private readonly now: () => string;

  constructor(
    private readonly storage: StorageLike | null,
    private readonly options: ProfileSaveSystemOptions,
  ) {
    this.storageKey = options.storageKey ?? PLATFORM_STORAGE_KEY;
    this.legacyProgressKey = options.legacyProgressKey ?? LEGACY_PROGRESS_STORAGE_KEY;
    this.legacyAudioKey = options.legacyAudioKey ?? LEGACY_AUDIO_STORAGE_KEY;
    this.now = options.now ?? (() => new Date().toISOString());
  }

  getTotalLevels(): number {
    return this.options.totalLevels;
  }

  read(): PlatformSaveSnapshot {
    if (!this.storage) {
      return createDefaultPlatformSnapshot(this.options.totalLevels, this.now);
    }

    const storedSnapshot = this.storage.getItem(this.storageKey);

    if (storedSnapshot) {
      try {
        const parsed = JSON.parse(storedSnapshot);
        const migrated = migratePlatformSnapshot(parsed, this.options.totalLevels, this.now);

        if (migrated) {
          const normalizedJson = JSON.stringify(migrated);

          if (storedSnapshot !== normalizedJson) {
            this.storage.setItem(this.storageKey, normalizedJson);
          }

          return migrated;
        }
      } catch {
        // Fall back to a legacy migration or a fresh snapshot.
      }
    }

    const legacySnapshot = migrateLegacySnapshot(
      this.storage,
      this.options.totalLevels,
      this.now,
      this.legacyProgressKey,
      this.legacyAudioKey,
    );
    const snapshot = legacySnapshot ?? createDefaultPlatformSnapshot(this.options.totalLevels, this.now);
    this.storage.setItem(this.storageKey, JSON.stringify(snapshot));
    return snapshot;
  }

  write(snapshot: PlatformSaveSnapshot): PlatformSaveSnapshot {
    const normalized = normalizePlatformSnapshot(snapshot, this.options.totalLevels, this.now);

    if (this.storage) {
      this.storage.setItem(this.storageKey, JSON.stringify(normalized));
    }

    return normalized;
  }

  listProfiles(): PlatformProfile[] {
    const snapshot = this.read();
    return PROFILE_IDS.map((profileId) => snapshot.profiles[profileId]);
  }

  getActiveProfile(): PlatformProfile {
    const snapshot = this.read();
    return snapshot.profiles[snapshot.activeProfileId];
  }

  setActiveProfile(profileId: ProfileSlotId): PlatformProfile {
    const snapshot = this.read();
    const timestamp = this.now();
    snapshot.activeProfileId = profileId;
    snapshot.profiles[profileId] = {
      ...snapshot.profiles[profileId],
      updatedAt: timestamp,
      lastPlayedAt: timestamp,
    };
    return this.write(snapshot).profiles[profileId];
  }

  renameProfile(profileId: ProfileSlotId, label: string): PlatformProfile {
    const snapshot = this.read();
    const currentProfile = snapshot.profiles[profileId];

    snapshot.profiles[profileId] = {
      ...currentProfile,
      label: normalizeProfileLabel(profileId, label),
      updatedAt: this.now(),
    };

    return this.write(snapshot).profiles[profileId];
  }

  patchSettings(patch: Partial<PlatformSettings>): PlatformSettings {
    const snapshot = this.read();
    snapshot.settings = normalizeSettings({
      ...snapshot.settings,
      ...patch,
    });
    return this.write(snapshot).settings;
  }

  updateActiveProfile(updater: (profile: PlatformProfile) => PlatformProfile): PlatformProfile {
    const snapshot = this.read();
    const activeProfileId = snapshot.activeProfileId;
    const currentProfile = snapshot.profiles[activeProfileId];
    const nextProfile = normalizeProfile(
      activeProfileId,
      updater(cloneJson(currentProfile)),
      this.options.totalLevels,
      this.now,
    );
    const timestamp = this.now();

    snapshot.profiles[activeProfileId] = {
      ...nextProfile,
      updatedAt: timestamp,
      lastPlayedAt: timestamp,
    };

    return this.write(snapshot).profiles[activeProfileId];
  }

  updateKeysProgress(updater: (progress: KeysCampaignSave) => KeysCampaignSave): KeysCampaignSave {
    return this.updateActiveProfile((profile) => ({
      ...profile,
      keys: updater(cloneJson(profile.keys)),
    })).keys;
  }

  updateAdventureProgress(
    updater: (progress: AdventureCampaignSave) => AdventureCampaignSave,
  ): AdventureCampaignSave {
    return this.updateActiveProfile((profile) => ({
      ...profile,
      adventure: updater(cloneJson(profile.adventure)),
    })).adventure;
  }

  resetKeysProgress(): KeysCampaignSave {
    return this.updateActiveProfile((profile) => ({
      ...profile,
      keys: createDefaultKeysProgress(this.options.totalLevels),
    })).keys;
  }

  resetAdventureProgress(): AdventureCampaignSave {
    return this.updateActiveProfile((profile) => ({
      ...profile,
      adventure: createDefaultAdventureProgress(),
    })).adventure;
  }

  resetProfile(
    profileId: ProfileSlotId,
    options: {
      preserveLabel?: boolean;
    } = {},
  ): PlatformProfile {
    const snapshot = this.read();
    const timestamp = this.now();
    const currentProfile = snapshot.profiles[profileId];
    const nextProfile = createDefaultProfile(profileId, this.options.totalLevels, timestamp);

    snapshot.profiles[profileId] = {
      ...nextProfile,
      label: options.preserveLabel === false ? nextProfile.label : currentProfile.label,
    };

    return this.write(snapshot).profiles[profileId];
  }

  resetActiveProfile(options?: { preserveLabel?: boolean }): PlatformProfile {
    return this.resetProfile(this.read().activeProfileId, options);
  }

  resetAll(): PlatformSaveSnapshot {
    const resetSnapshot = createDefaultPlatformSnapshot(this.options.totalLevels, this.now);

    if (this.storage?.removeItem) {
      this.storage.removeItem(this.storageKey);
    }

    return this.write(resetSnapshot);
  }
}

export function createBrowserProfileSaveSystem(totalLevels: number): ProfileSaveSystem {
  const storage = typeof window === 'undefined' ? null : window.localStorage;
  return new ProfileSaveSystem(storage, { totalLevels });
}
