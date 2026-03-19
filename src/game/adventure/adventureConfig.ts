import type {
  AdventureEnemyKind,
  AdventureEnemyStats,
  AdventureObjectiveId,
  AdventureResumePoint,
} from './types';

export const ADVENTURE_AREA_ID = 'cemetery-outskirts';
export const ADVENTURE_DEFAULT_RESUME_POINT = 'quartermaster-rack';
export const ADVENTURE_VICTORY_RESUME_POINT = 'ancient-obelisk';
export const ADVENTURE_OBJECTIVE_DEFEAT_WARDEN: AdventureObjectiveId = 'defeat-crypt-warden';
export const ADVENTURE_OBJECTIVE_RETURN_TO_OBELISK: AdventureObjectiveId = 'return-to-obelisk';

export const ADVENTURE_RESUME_POINTS: Record<string, AdventureResumePoint> = {
  'quartermaster-rack': { x: 210, y: 1400 },
  'moon-shrine': { x: 1460, y: 980 },
  'moon-forge': { x: 2050, y: 700 },
  'ancient-obelisk': { x: 2500, y: 500 },
};

export const ADVENTURE_ENEMY_STATS: Record<AdventureEnemyKind, AdventureEnemyStats> = {
  ghoul: {
    radius: 18,
    maxHealth: 48,
    speed: 130,
    damage: 10,
    expReward: 18,
    chaseRange: 250,
    attackRange: 42,
    color: 0x78a36f,
  },
  cultist: {
    radius: 18,
    maxHealth: 60,
    speed: 150,
    damage: 13,
    expReward: 24,
    chaseRange: 280,
    attackRange: 44,
    color: 0x9a6b84,
  },
  warden: {
    radius: 28,
    maxHealth: 240,
    speed: 120,
    damage: 22,
    expReward: 110,
    chaseRange: 360,
    attackRange: 56,
    color: 0x9174d0,
  },
};

function toTitleCase(parts: string[]): string {
  return parts.map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
}

export function formatAdventureLabel(value: string): string {
  return toTitleCase(value.split('-'));
}

export function formatAdventureResumePoint(resumePointId: string | null): string {
  return formatAdventureLabel(resumePointId ?? ADVENTURE_DEFAULT_RESUME_POINT);
}

export function formatAdventureObjective(objectiveId: string | null): string {
  switch (objectiveId) {
    case ADVENTURE_OBJECTIVE_DEFEAT_WARDEN:
      return 'Defeat the Crypt Warden';
    case ADVENTURE_OBJECTIVE_RETURN_TO_OBELISK:
      return 'Return to the Ancient Obelisk';
    default:
      return 'Push deeper into the crypt';
  }
}
