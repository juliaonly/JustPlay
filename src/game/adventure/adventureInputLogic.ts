import type { AdventureAttributeKey } from './types';

export interface AdventureMovementIntent {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export interface AdventureAttributeIntent {
  strength: boolean;
  dexterity: boolean;
  intelligence: boolean;
  vitality: boolean;
}

export function resolveAdventureMovementDirection(
  intent: AdventureMovementIntent,
): { x: number; y: number } {
  const x = (intent.left ? -1 : 0) + (intent.right ? 1 : 0);
  const y = (intent.up ? -1 : 0) + (intent.down ? 1 : 0);

  if (x === 0 && y === 0) {
    return { x: 0, y: 0 };
  }

  const length = Math.hypot(x, y);
  return {
    x: x / length,
    y: y / length,
  };
}

export function resolveAdventureAttributeChoice(
  intent: AdventureAttributeIntent,
): AdventureAttributeKey | null {
  if (intent.strength) {
    return 'strength';
  }

  if (intent.dexterity) {
    return 'dexterity';
  }

  if (intent.intelligence) {
    return 'intelligence';
  }

  if (intent.vitality) {
    return 'vitality';
  }

  return null;
}
