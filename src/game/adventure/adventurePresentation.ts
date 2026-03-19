import { formatAdventureLabel } from './adventureConfig';
import { ADVENTURE_CLASSES } from './adventureData';
import type { AdventureClassId, AdventurePlayerState } from './types';

export interface AdventureHudSnapshot {
  classId: AdventureClassId;
  playerState: AdventurePlayerState;
  currentResumePointId: string;
  enemiesLeft: number;
  bossDefeated: boolean;
  victory: boolean;
  playerDead: boolean;
}

export interface AdventureHudDisplayState {
  lifeRatio: number;
  manaRatio: number;
  experienceRatio: number;
  summaryText: string;
  objectiveText: string;
}

export function getAdventureIntroMessage(
  resumingSavedRun: boolean,
  currentResumePointId: string,
): string {
  return resumingSavedRun
    ? `Expedition resumed at ${formatAdventureLabel(currentResumePointId)}.`
    : 'Quest: defeat the Crypt Warden and awaken the Ancient Obelisk.';
}

export function buildAdventurePromptText(label: string | null): string {
  return label ? `E - ${label}` : '';
}

export function buildAdventureHudDisplay(
  snapshot: AdventureHudSnapshot,
): AdventureHudDisplayState {
  const { classId, playerState, currentResumePointId, enemiesLeft, bossDefeated, victory, playerDead } =
    snapshot;

  const lifeRatio = playerState.maxLife <= 0 ? 0 : playerState.life / playerState.maxLife;
  const manaRatio = playerState.maxMana <= 0 ? 0 : playerState.mana / playerState.maxMana;
  const experienceRatio =
    playerState.experienceToNext <= 0
      ? 0
      : playerState.experience / playerState.experienceToNext;
  const objectiveLabel = victory
    ? 'Quest: expedition logged. Return to the hub when ready.'
    : bossDefeated
      ? 'Quest: return to the Ancient Obelisk and interact to finish.'
      : 'Quest: push east and defeat the Crypt Warden.';

  return {
    lifeRatio,
    manaRatio,
    experienceRatio,
    summaryText: [
      `Lvl ${playerState.level}  |  ${ADVENTURE_CLASSES[classId].label}`,
      `Life ${Math.ceil(playerState.life)}/${playerState.maxLife}  Mana ${Math.ceil(playerState.mana)}/${playerState.maxMana}`,
      `Weapon: ${playerState.weaponName}`,
      `Checkpoint: ${formatAdventureLabel(currentResumePointId)}`,
      `Points: ${playerState.attributePoints}  |  EXP ${Math.floor(playerState.experience)}/${playerState.experienceToNext}`,
      `STR ${playerState.attributes.strength}  DEX ${playerState.attributes.dexterity}  INT ${playerState.attributes.intelligence}  VIT ${playerState.attributes.vitality}`,
    ].join('\n'),
    objectiveText: [
      objectiveLabel,
      `Enemies left: ${enemiesLeft}`,
      bossDefeated ? 'The obelisk is awake.' : 'The obelisk is still sealed.',
      playerDead
        ? 'Press Enter to return to class select.'
        : victory
          ? 'Press Enter to return to JustPlay.'
          : 'Spend points with 1/2/3/4.',
    ].join('\n'),
  };
}
