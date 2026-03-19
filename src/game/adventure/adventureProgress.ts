import type { AdventureCampaignSave, AdventureRunStatus } from '../core/ProfileSaveSystem';

import {
  ADVENTURE_AREA_ID,
  ADVENTURE_DEFAULT_RESUME_POINT,
  ADVENTURE_OBJECTIVE_DEFEAT_WARDEN,
  ADVENTURE_OBJECTIVE_RETURN_TO_OBELISK,
  ADVENTURE_RESUME_POINTS,
  ADVENTURE_VICTORY_RESUME_POINT,
} from './adventureConfig';
import type {
  AdventureClassId,
  AdventureEnemyKind,
  AdventureInteractableDefinition,
  AdventureObjectiveId,
  AdventurePlayerState,
  AdventureResumePoint,
} from './types';

export interface AdventureSceneInitData {
  classId?: AdventureClassId;
  resume?: boolean;
}

export interface AdventureResolvedSceneState {
  classId: AdventureClassId;
  loadedAdventureProgress: AdventureCampaignSave | null;
  resumingSavedRun: boolean;
  currentResumePointId: string;
}

export interface AdventureEnemyProgressSnapshot {
  id: string;
  kind: AdventureEnemyKind;
  dead: boolean;
}

export interface AdventureInteractableProgressSnapshot {
  id: string;
  kind: AdventureInteractableDefinition['kind'];
  used: boolean;
}

export interface AdventureRestoredRunState {
  currentResumePointId: string;
  defeatedEnemyIds: string[];
  usedInteractableIds: string[];
  bossDefeated: boolean;
  victory: boolean;
}

interface BuildAdventureCampaignSaveOptions {
  previousProgress: AdventureCampaignSave;
  classId: AdventureClassId;
  status: AdventureRunStatus;
  currentResumePointId: string;
  playerState: AdventurePlayerState;
  enemies: AdventureEnemyProgressSnapshot[];
  interactables: AdventureInteractableProgressSnapshot[];
  bossDefeated: boolean;
  timestamp: string;
  freshStart?: boolean;
  reviveAtCheckpoint?: boolean;
}

export function resolveAdventureSceneState(
  initData: AdventureSceneInitData,
  savedAdventure: AdventureCampaignSave,
): AdventureResolvedSceneState {
  const canResume =
    initData.resume === true
    && savedAdventure.status === 'active'
    && savedAdventure.classId !== null;

  return {
    resumingSavedRun: canResume,
    loadedAdventureProgress: canResume ? savedAdventure : null,
    classId: canResume
      ? savedAdventure.classId!
      : initData.classId ?? savedAdventure.classId ?? 'warrior',
    currentResumePointId: canResume
      ? savedAdventure.resumePointId ?? ADVENTURE_DEFAULT_RESUME_POINT
      : ADVENTURE_DEFAULT_RESUME_POINT,
  };
}

export function resolveAdventureRestoredRunState(
  progress: AdventureCampaignSave | null,
): AdventureRestoredRunState {
  if (!progress) {
    return {
      currentResumePointId: ADVENTURE_DEFAULT_RESUME_POINT,
      defeatedEnemyIds: [],
      usedInteractableIds: [],
      bossDefeated: false,
      victory: false,
    };
  }

  const defeatedEnemyIds = [...new Set(progress.defeatedEnemyIds)];

  return {
    currentResumePointId: progress.resumePointId ?? ADVENTURE_DEFAULT_RESUME_POINT,
    defeatedEnemyIds,
    usedInteractableIds: [...new Set(progress.usedInteractableIds)],
    bossDefeated: progress.defeatedBossIds.includes('warden') || defeatedEnemyIds.includes('warden'),
    victory: progress.status === 'cleared',
  };
}

export function resolveAdventureResumePoint(resumePointId: string | null): AdventureResumePoint {
  return ADVENTURE_RESUME_POINTS[resumePointId ?? '']
    ?? ADVENTURE_RESUME_POINTS[ADVENTURE_DEFAULT_RESUME_POINT];
}

export function getAdventureObjectiveId(bossDefeated: boolean): AdventureObjectiveId {
  return bossDefeated
    ? ADVENTURE_OBJECTIVE_RETURN_TO_OBELISK
    : ADVENTURE_OBJECTIVE_DEFEAT_WARDEN;
}

export function buildAdventureCampaignSave(
  options: BuildAdventureCampaignSaveOptions,
): AdventureCampaignSave {
  const {
    previousProgress,
    classId,
    status,
    currentResumePointId,
    playerState,
    enemies,
    interactables,
    bossDefeated,
    timestamp,
    freshStart = false,
    reviveAtCheckpoint = false,
  } = options;

  const defeatedEnemyIds = enemies.filter((enemy) => enemy.dead).map((enemy) => enemy.id);
  const defeatedBossIds = enemies
    .filter((enemy) => enemy.dead && enemy.kind === 'warden')
    .map((enemy) => enemy.id);
  const usedInteractableIds = interactables
    .filter((interactable) => interactable.used)
    .map((interactable) => interactable.id);
  const inventoryItemIds = interactables
    .filter((interactable) => interactable.used && interactable.kind === 'weapon-rack')
    .map((interactable) => interactable.id);

  return {
    ...previousProgress,
    status,
    classId,
    areaId: ADVENTURE_AREA_ID,
    resumePointId: status === 'cleared' ? ADVENTURE_VICTORY_RESUME_POINT : currentResumePointId,
    level: playerState.level,
    experience: Math.floor(playerState.experience),
    experienceToNext: playerState.experienceToNext,
    attributePoints: playerState.attributePoints,
    attributes: { ...playerState.attributes },
    life: reviveAtCheckpoint ? playerState.maxLife : Math.max(1, Math.round(playerState.life)),
    mana: reviveAtCheckpoint ? playerState.maxMana : Math.max(0, Math.round(playerState.mana)),
    unlockedAreaIds: [...new Set([...previousProgress.unlockedAreaIds, ADVENTURE_AREA_ID])],
    inventoryItemIds,
    defeatedBossIds,
    defeatedEnemyIds,
    usedInteractableIds,
    objectiveId: status === 'cleared' ? null : getAdventureObjectiveId(bossDefeated),
    weaponName: playerState.weaponName,
    attackBonus: playerState.attackBonus,
    skillBonus: playerState.skillBonus,
    lifeBonus: playerState.lifeBonus,
    manaBonus: playerState.manaBonus,
    lastStartedAt: freshStart ? timestamp : previousProgress.lastStartedAt ?? timestamp,
    lastSavedAt: timestamp,
    lastClearedAt: status === 'cleared' ? timestamp : freshStart ? null : previousProgress.lastClearedAt,
  };
}
