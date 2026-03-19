import { describe, expect, it } from 'vitest';

import type { AdventureCampaignSave } from '../core/ProfileSaveSystem';
import {
  allocateAdventureAttributePoint,
  applyAdventureExperienceGain,
  applyAdventureWeaponUpgrade,
  calculateAdventureAttackDamage,
  calculateAdventureSkillDamage,
  createAdventurePlayerState,
  getAdventureMoveSpeed,
  restoreAdventurePlayerResources,
} from './adventurePlayerState';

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

describe('adventurePlayerState', () => {
  it('creates a fresh player state with class defaults and computed resources', () => {
    const playerState = createAdventurePlayerState('warrior', null);

    expect(playerState.weaponName).toBe('Rust Sword');
    expect(playerState.level).toBe(1);
    expect(playerState.maxLife).toBe(280);
    expect(playerState.maxMana).toBe(102);
    expect(playerState.life).toBe(280);
    expect(playerState.mana).toBe(102);
  });

  it('restores a saved state and clamps saved resources into valid ranges', () => {
    const playerState = createAdventurePlayerState(
      'sorcerer',
      createAdventureProgress({
        classId: 'sorcerer',
        level: 4,
        experience: 22,
        experienceToNext: 81,
        attributes: {
          strength: 3,
          dexterity: 6,
          intelligence: 11,
          vitality: 5,
        },
        life: 999,
        mana: -12,
        weaponName: 'Moon Scepter',
        attackBonus: 7,
        skillBonus: 24,
        manaBonus: 32,
      }),
    );

    expect(playerState.weaponName).toBe('Moon Scepter');
    expect(playerState.maxLife).toBe(207);
    expect(playerState.maxMana).toBe(335);
    expect(playerState.life).toBe(207);
    expect(playerState.mana).toBe(0);
  });

  it('allocates attribute points while preserving current life and mana ratios', () => {
    const playerState = {
      ...createAdventurePlayerState('warrior', null),
      life: 140,
      mana: 51,
      attributePoints: 2,
    };

    const updatedState = allocateAdventureAttributePoint(playerState, 'vitality');

    expect(updatedState.attributePoints).toBe(1);
    expect(updatedState.attributes.vitality).toBe(8);
    expect(updatedState.maxLife).toBe(294);
    expect(updatedState.life).toBe(147);
    expect(updatedState.maxMana).toBe(102);
    expect(updatedState.mana).toBe(51);
  });

  it('computes movement speed and class-specific attack and skill damage', () => {
    const warrior = {
      ...createAdventurePlayerState('warrior', null),
      level: 3,
      attackBonus: 8,
      skillBonus: 4,
    };
    const sorcerer = {
      ...createAdventurePlayerState('sorcerer', null),
      level: 4,
      attackBonus: 7,
      skillBonus: 24,
    };

    expect(getAdventureMoveSpeed(warrior)).toBe(265);
    expect(calculateAdventureAttackDamage(warrior)).toBe(59);
    expect(calculateAdventureSkillDamage(warrior)).toBeCloseTo(78.8);
    expect(getAdventureMoveSpeed(sorcerer)).toBe(255);
    expect(calculateAdventureAttackDamage(sorcerer)).toBeCloseTo(47.8);
    expect(calculateAdventureSkillDamage(sorcerer)).toBeCloseTo(96.2);
  });

  it('applies experience gain, levels up, expands caps and restores part of both resources', () => {
    const playerState = {
      ...createAdventurePlayerState('warrior', null),
      life: 100,
      mana: 20,
      experience: 50,
      experienceToNext: 60,
    };

    const result = applyAdventureExperienceGain(playerState, 20);

    expect(result.didLevelUp).toBe(true);
    expect(result.levelsGained).toBe(1);
    expect(result.playerState.level).toBe(2);
    expect(result.playerState.attributePoints).toBe(3);
    expect(result.playerState.experience).toBe(10);
    expect(result.playerState.experienceToNext).toBe(81);
    expect(result.playerState.maxLife).toBe(288);
    expect(result.playerState.maxMana).toBe(107);
    expect(result.playerState.life).toBeCloseTo(189.2571, 3);
    expect(result.playerState.mana).toBeCloseTo(58.4304, 3);
  });

  it('applies weapon upgrades and shrine-style restoration through pure helpers', () => {
    const upgradedState = applyAdventureWeaponUpgrade(createAdventurePlayerState('sorcerer', null), {
      name: 'Moon Scepter',
      attackBonus: 7,
      skillBonus: 24,
      lifeBonus: 0,
      manaBonus: 32,
    });
    const restoredState = restoreAdventurePlayerResources(
      {
        ...upgradedState,
        life: 40,
        mana: 50,
      },
      0.45,
      0.55,
    );

    expect(upgradedState.weaponName).toBe('Moon Scepter');
    expect(upgradedState.maxMana).toBe(292);
    expect(upgradedState.attackBonus).toBe(7);
    expect(upgradedState.skillBonus).toBe(24);
    expect(restoredState.life).toBeCloseTo(116.05, 3);
    expect(restoredState.mana).toBeCloseTo(210.6, 3);
  });
});
