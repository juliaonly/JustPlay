import type {
  AdventureClassTemplate,
  AdventureEnemySpawn,
  AdventureInteractableDefinition,
  AdventureWallDefinition,
} from './types';

export const ADVENTURE_WORLD = {
  width: 2800,
  height: 1700,
};

export const ADVENTURE_CLASSES: Record<string, AdventureClassTemplate> = {
  warrior: {
    id: 'warrior',
    label: 'Warrior',
    description: 'Frontline bruiser with heavy melee and a ground slam skill.',
    tint: 0xc7784f,
    baseAttributes: {
      strength: 8,
      dexterity: 5,
      intelligence: 3,
      vitality: 7,
    },
    baseLife: 150,
    baseMana: 48,
    baseAttack: 24,
    baseSkill: 42,
    moveSpeed: 255,
    attackCooldown: 270,
    skillCooldown: 1600,
    skillManaCost: 18,
    attackRange: 86,
  },
  sorcerer: {
    id: 'sorcerer',
    label: 'Sorcerer',
    description: 'Ranged caster with a bolt attack and a spread-burst skill.',
    tint: 0x6a93f0,
    baseAttributes: {
      strength: 3,
      dexterity: 5,
      intelligence: 9,
      vitality: 4,
    },
    baseLife: 96,
    baseMana: 128,
    baseAttack: 16,
    baseSkill: 34,
    moveSpeed: 245,
    attackCooldown: 420,
    skillCooldown: 1450,
    skillManaCost: 22,
    attackRange: 0,
  },
};

export const ADVENTURE_WALLS: AdventureWallDefinition[] = [
  { x: 760, y: 1320, width: 40, height: 620 },
  { x: 1080, y: 1000, width: 640, height: 40 },
  { x: 1440, y: 1320, width: 40, height: 640 },
  { x: 1740, y: 740, width: 620, height: 40 },
  { x: 2140, y: 1120, width: 40, height: 760 },
  { x: 2440, y: 1320, width: 640, height: 40 },
  { x: 1180, y: 520, width: 320, height: 40 },
  { x: 420, y: 820, width: 240, height: 40 },
  { x: 2460, y: 520, width: 200, height: 40 },
];

export const ADVENTURE_ENEMIES: AdventureEnemySpawn[] = [
  { id: 'ghoul-a', kind: 'ghoul', x: 520, y: 1380 },
  { id: 'ghoul-b', kind: 'ghoul', x: 620, y: 1260 },
  { id: 'cultist-a', kind: 'cultist', x: 920, y: 1160 },
  { id: 'ghoul-c', kind: 'ghoul', x: 980, y: 1460 },
  { id: 'cultist-b', kind: 'cultist', x: 1340, y: 860 },
  { id: 'ghoul-d', kind: 'ghoul', x: 1600, y: 1220 },
  { id: 'ghoul-e', kind: 'ghoul', x: 1740, y: 980 },
  { id: 'cultist-c', kind: 'cultist', x: 1940, y: 620 },
  { id: 'ghoul-f', kind: 'ghoul', x: 2240, y: 860 },
  { id: 'cultist-d', kind: 'cultist', x: 2360, y: 1220 },
  { id: 'warden', kind: 'warden', x: 2500, y: 380 },
];

export const ADVENTURE_INTERACTABLES: AdventureInteractableDefinition[] = [
  {
    id: 'quartermaster-rack',
    kind: 'weapon-rack',
    x: 320,
    y: 1320,
    width: 52,
    height: 52,
    label: 'Quartermaster Rack',
    description: 'A class-tuned starter weapon waits here.',
    weaponByClass: {
      warrior: {
        name: 'Iron Longsword',
        attackBonus: 8,
        skillBonus: 4,
        lifeBonus: 12,
        manaBonus: 0,
      },
      sorcerer: {
        name: 'Novice Wand',
        attackBonus: 5,
        skillBonus: 12,
        lifeBonus: 0,
        manaBonus: 20,
      },
    },
  },
  {
    id: 'moon-shrine',
    kind: 'shrine',
    x: 1520,
    y: 900,
    width: 54,
    height: 54,
    label: 'Moon Shrine',
    description: 'Restores a large chunk of life and mana once.',
  },
  {
    id: 'moon-forge',
    kind: 'weapon-rack',
    x: 2140,
    y: 620,
    width: 52,
    height: 52,
    label: 'Moon Forge',
    description: 'The deep forge holds a stronger class weapon.',
    weaponByClass: {
      warrior: {
        name: 'Grave Cleaver',
        attackBonus: 14,
        skillBonus: 8,
        lifeBonus: 16,
        manaBonus: 0,
      },
      sorcerer: {
        name: 'Moon Scepter',
        attackBonus: 7,
        skillBonus: 24,
        lifeBonus: 0,
        manaBonus: 32,
      },
    },
  },
  {
    id: 'ancient-obelisk',
    kind: 'obelisk',
    x: 2620,
    y: 360,
    width: 76,
    height: 120,
    label: 'Ancient Obelisk',
    description: 'It will only answer after the Crypt Warden falls.',
  },
];
