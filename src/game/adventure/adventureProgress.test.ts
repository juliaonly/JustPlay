import { describe, expect, it } from 'vitest';

import type { AdventureCampaignSave } from '../core/ProfileSaveSystem';
import {
  ADVENTURE_AREA_ID,
  ADVENTURE_DEFAULT_RESUME_POINT,
  ADVENTURE_VICTORY_RESUME_POINT,
} from './adventureConfig';
import {
  buildAdventureCampaignSave,
  resolveAdventureRestoredRunState,
  resolveAdventureResumePoint,
  resolveAdventureSceneState,
} from './adventureProgress';

function createAdventureProgress(
  overrides: Partial<AdventureCampaignSave> = {},
): AdventureCampaignSave {
  return {
    status: 'idle',
    classId: null,
    areaId: '',
    resumePointId: null,
    level: 1,
    experience: 0,
    experienceToNext: 60,
    attributePoints: 0,
    attributes: {
      strength: 0,
      dexterity: 0,
      intelligence: 0,
      vitality: 0,
    },
    life: 0,
    mana: 0,
    unlockedAreaIds: [],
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
    ...overrides,
  };
}

describe('adventureProgress', () => {
  it('resolves scene init state from an active saved run when resume is requested', () => {
    const savedAdventure = createAdventureProgress({
      status: 'active',
      classId: 'sorcerer',
      resumePointId: 'moon-shrine',
    });

    const resolvedState = resolveAdventureSceneState(
      { classId: 'warrior', resume: true },
      savedAdventure,
    );

    expect(resolvedState.resumingSavedRun).toBe(true);
    expect(resolvedState.loadedAdventureProgress).toBe(savedAdventure);
    expect(resolvedState.classId).toBe('sorcerer');
    expect(resolvedState.currentResumePointId).toBe('moon-shrine');
  });

  it('falls back to a fresh start when the saved run is not resumable', () => {
    const savedAdventure = createAdventureProgress({
      status: 'cleared',
      classId: 'sorcerer',
      resumePointId: 'moon-forge',
    });

    const resolvedState = resolveAdventureSceneState({ resume: true }, savedAdventure);

    expect(resolvedState.resumingSavedRun).toBe(false);
    expect(resolvedState.loadedAdventureProgress).toBeNull();
    expect(resolvedState.classId).toBe('sorcerer');
    expect(resolvedState.currentResumePointId).toBe(ADVENTURE_DEFAULT_RESUME_POINT);
  });

  it('restores checkpoint, defeat state and victory flags from persisted progress', () => {
    const restoredState = resolveAdventureRestoredRunState(
      createAdventureProgress({
        status: 'cleared',
        resumePointId: 'ancient-obelisk',
        defeatedBossIds: ['warden'],
        defeatedEnemyIds: ['ghoul-a', 'warden', 'ghoul-a'],
        usedInteractableIds: ['moon-shrine', 'moon-shrine'],
      }),
    );

    expect(restoredState.currentResumePointId).toBe('ancient-obelisk');
    expect(restoredState.defeatedEnemyIds).toEqual(['ghoul-a', 'warden']);
    expect(restoredState.usedInteractableIds).toEqual(['moon-shrine']);
    expect(restoredState.bossDefeated).toBe(true);
    expect(restoredState.victory).toBe(true);
  });

  it('resolves resume coordinates and falls back to the default checkpoint', () => {
    expect(resolveAdventureResumePoint('moon-forge')).toEqual({ x: 2050, y: 700 });
    expect(resolveAdventureResumePoint('missing-point')).toEqual({ x: 210, y: 1400 });
    expect(resolveAdventureResumePoint(null)).toEqual({ x: 210, y: 1400 });
  });

  it('builds an active adventure snapshot from runtime state', () => {
    const snapshot = buildAdventureCampaignSave({
      previousProgress: createAdventureProgress({
        unlockedAreaIds: [ADVENTURE_AREA_ID],
        lastStartedAt: '2026-03-18T10:00:00.000Z',
      }),
      classId: 'warrior',
      status: 'active',
      currentResumePointId: 'moon-forge',
      playerState: {
        classId: 'warrior',
        level: 4,
        experience: 18.8,
        experienceToNext: 81,
        attributePoints: 2,
        attributes: {
          strength: 9,
          dexterity: 6,
          intelligence: 3,
          vitality: 8,
        },
        life: 41.4,
        maxLife: 190,
        mana: 22.6,
        maxMana: 64,
        weaponName: 'Iron Longsword',
        attackBonus: 8,
        skillBonus: 4,
        lifeBonus: 12,
        manaBonus: 0,
      },
      enemies: [
        { id: 'ghoul-a', kind: 'ghoul', dead: true },
        { id: 'warden', kind: 'warden', dead: true },
        { id: 'cultist-a', kind: 'cultist', dead: false },
      ],
      interactables: [
        { id: 'quartermaster-rack', kind: 'weapon-rack', used: true },
        { id: 'moon-shrine', kind: 'shrine', used: true },
        { id: 'ancient-obelisk', kind: 'obelisk', used: false },
      ],
      bossDefeated: true,
      timestamp: '2026-03-18T10:15:00.000Z',
      reviveAtCheckpoint: true,
    });

    expect(snapshot.status).toBe('active');
    expect(snapshot.areaId).toBe(ADVENTURE_AREA_ID);
    expect(snapshot.resumePointId).toBe('moon-forge');
    expect(snapshot.objectiveId).toBe('return-to-obelisk');
    expect(snapshot.life).toBe(190);
    expect(snapshot.mana).toBe(64);
    expect(snapshot.inventoryItemIds).toEqual(['quartermaster-rack']);
    expect(snapshot.defeatedBossIds).toEqual(['warden']);
    expect(snapshot.defeatedEnemyIds).toEqual(['ghoul-a', 'warden']);
    expect(snapshot.usedInteractableIds).toEqual(['quartermaster-rack', 'moon-shrine']);
    expect(snapshot.lastStartedAt).toBe('2026-03-18T10:00:00.000Z');
    expect(snapshot.lastSavedAt).toBe('2026-03-18T10:15:00.000Z');
    expect(snapshot.lastClearedAt).toBeNull();
  });

  it('builds a cleared adventure snapshot with a forced obelisk resume point', () => {
    const snapshot = buildAdventureCampaignSave({
      previousProgress: createAdventureProgress({
        lastStartedAt: '2026-03-18T10:00:00.000Z',
        lastClearedAt: null,
      }),
      classId: 'sorcerer',
      status: 'cleared',
      currentResumePointId: 'moon-shrine',
      playerState: {
        classId: 'sorcerer',
        level: 6,
        experience: 44.2,
        experienceToNext: 120,
        attributePoints: 3,
        attributes: {
          strength: 3,
          dexterity: 6,
          intelligence: 12,
          vitality: 5,
        },
        life: 72.4,
        maxLife: 120,
        mana: 91.2,
        maxMana: 172,
        weaponName: 'Moon Scepter',
        attackBonus: 7,
        skillBonus: 24,
        lifeBonus: 0,
        manaBonus: 32,
      },
      enemies: [{ id: 'warden', kind: 'warden', dead: true }],
      interactables: [{ id: 'ancient-obelisk', kind: 'obelisk', used: true }],
      bossDefeated: true,
      timestamp: '2026-03-18T10:32:00.000Z',
    });

    expect(snapshot.status).toBe('cleared');
    expect(snapshot.resumePointId).toBe(ADVENTURE_VICTORY_RESUME_POINT);
    expect(snapshot.objectiveId).toBeNull();
    expect(snapshot.life).toBe(72);
    expect(snapshot.mana).toBe(91);
    expect(snapshot.lastStartedAt).toBe('2026-03-18T10:00:00.000Z');
    expect(snapshot.lastClearedAt).toBe('2026-03-18T10:32:00.000Z');
  });
});
