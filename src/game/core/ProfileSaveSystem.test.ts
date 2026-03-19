import { describe, expect, it } from 'vitest';

import {
  LEGACY_AUDIO_STORAGE_KEY,
  LEGACY_PROGRESS_STORAGE_KEY,
  PLATFORM_STORAGE_KEY,
  ProfileSaveSystem,
} from './ProfileSaveSystem';
import { SettingsStore } from './SettingsStore';

class MemoryStorage {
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

describe('ProfileSaveSystem', () => {
  it('migrates legacy progress and audio flags into the platform snapshot', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      LEGACY_PROGRESS_STORAGE_KEY,
      JSON.stringify({
        unlockedLevel: 99,
        completedLevelIds: ['grim-porch', 42, 'grim-porch'],
      }),
    );
    storage.setItem(LEGACY_AUDIO_STORAGE_KEY, 'false');

    const system = new ProfileSaveSystem(storage, {
      totalLevels: 6,
      now: () => '2026-03-17T00:00:00.000Z',
    });

    const snapshot = system.read();

    expect(snapshot.version).toBe(2);
    expect(snapshot.settings.audioMuted).toBe(true);
    expect(snapshot.profiles['slot-1'].keys.unlockedLevel).toBe(6);
    expect(snapshot.profiles['slot-1'].keys.completedLevelIds).toEqual(['grim-porch']);
    expect(storage.getItem(PLATFORM_STORAGE_KEY)).toContain('"activeProfileId":"slot-1"');
  });

  it('keeps three save slots and lets the active profile change safely', () => {
    const storage = new MemoryStorage();
    const system = new ProfileSaveSystem(storage, {
      totalLevels: 4,
      now: () => '2026-03-17T00:00:00.000Z',
    });

    const switchedProfile = system.setActiveProfile('slot-2');

    expect(system.read().activeProfileId).toBe('slot-2');
    expect(system.listProfiles()).toHaveLength(3);
    expect(switchedProfile.label).toBe('Profile II');
  });

  it('renames a slot and preserves its custom label when the slot is reset', () => {
    const storage = new MemoryStorage();
    const system = new ProfileSaveSystem(storage, {
      totalLevels: 4,
      now: () => '2026-03-17T00:00:00.000Z',
    });

    system.setActiveProfile('slot-2');
    const renamedProfile = system.renameProfile('slot-2', '  Lantern Watch  ');

    system.updateKeysProgress((progress) => ({
      ...progress,
      unlockedLevel: 4,
      completedLevelIds: ['grim-porch', 'spiked-hall'],
    }));
    system.updateAdventureProgress((progress) => ({
      ...progress,
      status: 'active',
      classId: 'warrior',
      resumePointId: 'quartermaster-rack',
    }));

    const resetProfile = system.resetActiveProfile();

    expect(renamedProfile.label).toBe('Lantern Watch');
    expect(resetProfile.label).toBe('Lantern Watch');
    expect(resetProfile.keys.unlockedLevel).toBe(1);
    expect(resetProfile.keys.completedLevelIds).toEqual([]);
    expect(resetProfile.adventure.status).toBe('idle');
    expect(resetProfile.adventure.classId).toBeNull();
    expect(resetProfile.lastPlayedAt).toBeNull();

    const fallbackProfile = system.renameProfile('slot-2', '   ');

    expect(fallbackProfile.label).toBe('Profile II');
  });

  it('persists adventure run checkpoints and resume metadata inside the shared snapshot', () => {
    const storage = new MemoryStorage();
    const system = new ProfileSaveSystem(storage, {
      totalLevels: 4,
      now: () => '2026-03-17T00:00:00.000Z',
    });

    const adventure = system.updateAdventureProgress((progress) => ({
      ...progress,
      status: 'active',
      classId: 'sorcerer',
      areaId: 'cemetery-outskirts',
      resumePointId: 'moon-shrine',
      level: 4,
      experience: 18,
      experienceToNext: 81,
      attributePoints: 2,
      attributes: {
        strength: 3,
        dexterity: 6,
        intelligence: 11,
        vitality: 5,
      },
      life: 88,
      mana: 132,
      unlockedAreaIds: ['cemetery-outskirts'],
      inventoryItemIds: ['quartermaster-rack', 'moon-forge'],
      defeatedBossIds: ['warden'],
      defeatedEnemyIds: ['ghoul-a', 'warden'],
      usedInteractableIds: ['quartermaster-rack', 'moon-shrine'],
      objectiveId: 'return-to-obelisk',
      weaponName: 'Moon Scepter',
      attackBonus: 7,
      skillBonus: 24,
      lifeBonus: 0,
      manaBonus: 32,
      lastStartedAt: '2026-03-17T00:00:00.000Z',
      lastSavedAt: '2026-03-17T00:10:00.000Z',
      lastClearedAt: null,
    }));

    const storedSnapshot = JSON.parse(storage.getItem(PLATFORM_STORAGE_KEY) ?? '{}');

    expect(adventure.classId).toBe('sorcerer');
    expect(adventure.resumePointId).toBe('moon-shrine');
    expect(system.getActiveProfile().adventure.usedInteractableIds).toEqual([
      'quartermaster-rack',
      'moon-shrine',
    ]);
    expect(storedSnapshot.profiles['slot-1'].adventure.status).toBe('active');
    expect(storedSnapshot.profiles['slot-1'].adventure.defeatedEnemyIds).toEqual([
      'ghoul-a',
      'warden',
    ]);
  });
});

describe('SettingsStore', () => {
  it('clamps channel volumes and persists toggle state', () => {
    const storage = new MemoryStorage();
    const system = new ProfileSaveSystem(storage, {
      totalLevels: 4,
      now: () => '2026-03-17T00:00:00.000Z',
    });
    const settings = new SettingsStore(system);

    settings.setVolume('musicVolume', 3);
    settings.toggleAudioMuted();
    settings.toggleReduceScreenShake();
    settings.toggleKeyboardPrompts();
    settings.toggleHighContrastHud();
    settings.cycleDifficultyPreset();

    expect(settings.getSnapshot().musicVolume).toBe(1);
    expect(settings.getSnapshot().audioMuted).toBe(true);
    expect(settings.getSnapshot().reduceScreenShake).toBe(true);
    expect(settings.getSnapshot().keyboardPrompts).toBe(false);
    expect(settings.getSnapshot().highContrastHud).toBe(true);
    expect(settings.getSnapshot().difficultyPreset).toBe('hard');
    expect(settings.getEffectiveVolume('music')).toBe(0);
  });
});
