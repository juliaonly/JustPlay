import type { AdventureCampaignSave } from '../core/ProfileSaveSystem';

import { ADVENTURE_CLASSES } from './adventureData';
import type {
  AdventureAttributeKey,
  AdventureClassId,
  AdventurePlayerState,
  WeaponUpgrade,
} from './types';

export interface AdventureExperienceGainResult {
  playerState: AdventurePlayerState;
  levelsGained: number;
  didLevelUp: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getDefaultWeaponName(classId: AdventureClassId): string {
  return classId === 'warrior' ? 'Rust Sword' : 'Apprentice Focus';
}

export function recalculateAdventurePlayerState(
  playerState: AdventurePlayerState,
  preserveRatios: boolean,
): AdventurePlayerState {
  const lifeRatio =
    preserveRatios && playerState.maxLife > 0
      ? playerState.life / playerState.maxLife
      : 1;
  const manaRatio =
    preserveRatios && playerState.maxMana > 0
      ? playerState.mana / playerState.maxMana
      : 1;

  const template = ADVENTURE_CLASSES[playerState.classId];
  const maxLife = Math.round(
    template.baseLife
    + playerState.attributes.vitality * 14
    + playerState.attributes.strength * 3
    + playerState.level * 8
    + playerState.lifeBonus,
  );
  const maxMana = Math.round(
    template.baseMana
    + playerState.attributes.intelligence * 13
    + playerState.attributes.dexterity * 2
    + playerState.level * 5
    + playerState.manaBonus,
  );

  return {
    ...playerState,
    attributes: { ...playerState.attributes },
    maxLife,
    maxMana,
    life: clamp(maxLife * lifeRatio, 1, maxLife),
    mana: clamp(maxMana * manaRatio, 0, maxMana),
  };
}

export function createAdventurePlayerState(
  classId: AdventureClassId,
  savedProgress: AdventureCampaignSave | null,
): AdventurePlayerState {
  const classTemplate = ADVENTURE_CLASSES[classId];
  const playerState = recalculateAdventurePlayerState(
    {
      classId,
      level: savedProgress?.level ?? 1,
      experience: savedProgress?.experience ?? 0,
      experienceToNext: savedProgress?.experienceToNext ?? 60,
      attributePoints: savedProgress?.attributePoints ?? 0,
      attributes: savedProgress ? { ...savedProgress.attributes } : { ...classTemplate.baseAttributes },
      life: 0,
      maxLife: 0,
      mana: 0,
      maxMana: 0,
      weaponName: savedProgress?.weaponName ?? getDefaultWeaponName(classId),
      attackBonus: savedProgress?.attackBonus ?? 0,
      skillBonus: savedProgress?.skillBonus ?? 0,
      lifeBonus: savedProgress?.lifeBonus ?? 0,
      manaBonus: savedProgress?.manaBonus ?? 0,
    },
    false,
  );

  if (!savedProgress) {
    return playerState;
  }

  return {
    ...playerState,
    life: clamp(savedProgress.life, 1, playerState.maxLife),
    mana: clamp(savedProgress.mana, 0, playerState.maxMana),
  };
}

export function getAdventureMoveSpeed(playerState: AdventurePlayerState): number {
  return ADVENTURE_CLASSES[playerState.classId].moveSpeed + playerState.attributes.dexterity * 2;
}

export function allocateAdventureAttributePoint(
  playerState: AdventurePlayerState,
  attribute: AdventureAttributeKey,
): AdventurePlayerState {
  if (playerState.attributePoints <= 0) {
    return playerState;
  }

  return recalculateAdventurePlayerState(
    {
      ...playerState,
      attributePoints: playerState.attributePoints - 1,
      attributes: {
        ...playerState.attributes,
        [attribute]: playerState.attributes[attribute] + 1,
      },
    },
    true,
  );
}

export function calculateAdventureAttackDamage(playerState: AdventurePlayerState): number {
  const classTemplate = ADVENTURE_CLASSES[playerState.classId];

  if (playerState.classId === 'warrior') {
    return (
      classTemplate.baseAttack
      + playerState.attackBonus
      + playerState.attributes.strength * 2
      + playerState.attributes.dexterity
      + playerState.level * 2
    );
  }

  return (
    classTemplate.baseAttack
    + playerState.attackBonus
    + playerState.attributes.intelligence * 1.7
    + playerState.attributes.dexterity * 0.7
    + playerState.level * 1.5
  );
}

export function calculateAdventureSkillDamage(playerState: AdventurePlayerState): number {
  const classTemplate = ADVENTURE_CLASSES[playerState.classId];

  if (playerState.classId === 'warrior') {
    return (
      classTemplate.baseSkill
      + playerState.skillBonus
      + playerState.attributes.strength * 2.4
      + playerState.attributes.vitality
      + playerState.level * 2.2
    );
  }

  return (
    classTemplate.baseSkill
    + playerState.skillBonus
    + playerState.attributes.intelligence * 2.8
    + playerState.attributes.dexterity
    + playerState.level * 2
  );
}

export function restoreAdventurePlayerResources(
  playerState: AdventurePlayerState,
  lifeRatio: number,
  manaRatio: number,
): AdventurePlayerState {
  return {
    ...playerState,
    life: Math.min(playerState.maxLife, playerState.life + playerState.maxLife * lifeRatio),
    mana: Math.min(playerState.maxMana, playerState.mana + playerState.maxMana * manaRatio),
  };
}

export function applyAdventureExperienceGain(
  playerState: AdventurePlayerState,
  amount: number,
): AdventureExperienceGainResult {
  let nextPlayerState: AdventurePlayerState = {
    ...playerState,
    attributes: { ...playerState.attributes },
    experience: playerState.experience + amount,
  };
  let levelsGained = 0;

  while (nextPlayerState.experience >= nextPlayerState.experienceToNext) {
    nextPlayerState = recalculateAdventurePlayerState(
      {
        ...nextPlayerState,
        experience: nextPlayerState.experience - nextPlayerState.experienceToNext,
        level: nextPlayerState.level + 1,
        attributePoints: nextPlayerState.attributePoints + 3,
        experienceToNext: Math.round(nextPlayerState.experienceToNext * 1.35),
      },
      true,
    );
    nextPlayerState = restoreAdventurePlayerResources(nextPlayerState, 0.3, 0.35);
    levelsGained += 1;
  }

  return {
    playerState: nextPlayerState,
    levelsGained,
    didLevelUp: levelsGained > 0,
  };
}

export function applyAdventureWeaponUpgrade(
  playerState: AdventurePlayerState,
  upgrade: WeaponUpgrade,
): AdventurePlayerState {
  return recalculateAdventurePlayerState(
    {
      ...playerState,
      weaponName: upgrade.name,
      attackBonus: playerState.attackBonus + upgrade.attackBonus,
      skillBonus: playerState.skillBonus + upgrade.skillBonus,
      lifeBonus: playerState.lifeBonus + upgrade.lifeBonus,
      manaBonus: playerState.manaBonus + upgrade.manaBonus,
    },
    true,
  );
}
