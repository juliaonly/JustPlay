import type { AdventureRunStatus } from '../core/ProfileSaveSystem';
import { SCENE_KEYS } from '../core/sceneKeys';

export interface AdventureTransitionState {
  pendingPersistStatus: AdventureRunStatus;
  restoreResourcesOnPersist: boolean;
}

export function isAdventureTerminalState(playerDead: boolean, victory: boolean): boolean {
  return playerDead || victory;
}

export function getAdventureTerminalSceneKey(victory: boolean): string {
  return victory ? SCENE_KEYS.MAIN_MENU : SCENE_KEYS.ADVENTURE_MENU;
}

export function getAdventureTransitionState(
  victory: boolean,
  playerDead: boolean,
): AdventureTransitionState {
  return {
    pendingPersistStatus: victory ? 'cleared' : 'active',
    restoreResourcesOnPersist: playerDead && !victory,
  };
}
