import { ADVENTURE_VICTORY_RESUME_POINT } from './adventureConfig';
import type {
  AdventureClassId,
  AdventureInteractableDefinition,
  AdventureInteractableKind,
  WeaponUpgrade,
} from './types';

export interface AdventureInteractableRuntimeStyle {
  fillColor: number;
  fillAlpha: number;
}

export interface AdventureInteractionContext {
  classId: AdventureClassId;
  bossDefeated: boolean;
  victory: boolean;
}

export interface AdventureInteractionResolutionContext extends AdventureInteractionContext {
  used: boolean;
}

export type AdventureInteractionResult =
  | { kind: 'none'; consumeInteractable: false }
  | { kind: 'blocked'; consumeInteractable: false; message: string; durationMs: number }
  | {
      kind: 'weapon-upgrade';
      consumeInteractable: true;
      resumePointId: string;
      upgrade: WeaponUpgrade;
      message: string;
      durationMs: number;
    }
  | {
      kind: 'shrine';
      consumeInteractable: true;
      resumePointId: string;
      lifeRestoreRatio: number;
      manaRestoreRatio: number;
      message: string;
      durationMs: number;
    }
  | {
      kind: 'victory';
      consumeInteractable: false;
      resumePointId: string;
      message: string;
      durationMs: number;
    };

export function getAdventureInteractableStyle(
  kind: AdventureInteractableKind,
  used: boolean,
): AdventureInteractableRuntimeStyle {
  if (kind === 'weapon-rack') {
    return {
      fillColor: used ? 0x424b56 : 0xb88a52,
      fillAlpha: used ? 0.55 : 0.95,
    };
  }

  if (kind === 'shrine') {
    return {
      fillColor: used ? 0x3f4f63 : 0x67a3c7,
      fillAlpha: used ? 0.55 : 0.95,
    };
  }

  return {
    fillColor: 0x8e6be0,
    fillAlpha: 0.95,
  };
}

export function canAdventureInteractableShowPrompt(
  definition: AdventureInteractableDefinition,
  used: boolean,
): boolean {
  if (definition.kind === 'weapon-rack' || definition.kind === 'shrine') {
    return !used;
  }

  return true;
}

export function resolveAdventureInteraction(
  definition: AdventureInteractableDefinition,
  context: AdventureInteractionResolutionContext,
): AdventureInteractionResult {
  switch (definition.kind) {
    case 'weapon-rack': {
      if (context.used || !definition.weaponByClass) {
        return { kind: 'none', consumeInteractable: false };
      }

      return {
        kind: 'weapon-upgrade',
        consumeInteractable: true,
        resumePointId: definition.id,
        upgrade: definition.weaponByClass[context.classId],
        message: `Equipped ${definition.weaponByClass[context.classId].name}.`,
        durationMs: 2200,
      };
    }
    case 'shrine':
      if (context.used) {
        return { kind: 'none', consumeInteractable: false };
      }

      return {
        kind: 'shrine',
        consumeInteractable: true,
        resumePointId: definition.id,
        lifeRestoreRatio: 0.45,
        manaRestoreRatio: 0.55,
        message: 'Moon Shrine restores your reserves.',
        durationMs: 1800,
      };
    case 'obelisk':
      if (!context.bossDefeated) {
        return {
          kind: 'blocked',
          consumeInteractable: false,
          message: 'The obelisk rejects you. Something stronger still lives.',
          durationMs: 2000,
        };
      }

      if (context.victory) {
        return { kind: 'none', consumeInteractable: false };
      }

      return {
        kind: 'victory',
        consumeInteractable: false,
        resumePointId: ADVENTURE_VICTORY_RESUME_POINT,
        message: 'Adventure prototype clear. Press Enter to return to JustPlay.',
        durationMs: 5000,
      };
    default:
      return { kind: 'none', consumeInteractable: false };
  }
}
