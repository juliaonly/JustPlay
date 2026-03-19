import grimPorchMap from '../../assets/tilemaps/keys/chapter-1/grim-porch.json';
import spikedHallMap from '../../assets/tilemaps/keys/chapter-1/spiked-hall.json';
import bellSwitchMap from '../../assets/tilemaps/keys/chapter-1/bell-switch.json';
import atticLiftMap from '../../assets/tilemaps/keys/chapter-1/attic-lift.json';

import type {
  CheckpointDefinition,
  CollectibleDefinition,
  DoorDefinition,
  KeyDefinition,
  LevelDefinition,
  LevelRankingTargets,
  RectEntityDefinition,
  SecretDefinition,
  SpawnPoint,
  SwitchDefinition,
} from '../types/level';

type TiledPropertyValue = boolean | number | string;

interface TiledProperty {
  name: string;
  value: TiledPropertyValue;
}

interface TiledObject {
  id: number;
  x: number;
  y: number;
  width?: number;
  height?: number;
  point?: boolean;
  properties?: TiledProperty[];
}

interface TiledObjectLayer {
  type: 'objectgroup';
  name: string;
  objects: TiledObject[];
}

interface TiledTileLayer {
  type: 'tilelayer';
  name: string;
  data: number[];
}

interface TiledMapData {
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  layers: Array<TiledObjectLayer | TiledTileLayer>;
  properties?: TiledProperty[];
}

interface KeysTiledLevelSource {
  index: number;
  assetKey: string;
  mapData: TiledMapData;
  rankingTargets?: LevelRankingTargets;
}

const CHAPTER_ID = 'chapter-1';
const CHAPTER_LABEL = 'Chapter I - Foyer of Ash';
const TILESET_NAME = 'keys-chapter-floor';
const TILESET_IMAGE_KEY = 'tileset-keys-chapter-floor';

export const KEYS_CHAPTER_1_TILEMAPS = [
  {
    key: 'keys-chapter-1-grim-porch',
    label: 'Keys Chapter 1 - Grim Porch',
    path: 'assets/tilemaps/keys/chapter-1/grim-porch.json',
  },
  {
    key: 'keys-chapter-1-spiked-hall',
    label: 'Keys Chapter 1 - Spiked Hall',
    path: 'assets/tilemaps/keys/chapter-1/spiked-hall.json',
  },
  {
    key: 'keys-chapter-1-bell-switch',
    label: 'Keys Chapter 1 - Bell Switch',
    path: 'assets/tilemaps/keys/chapter-1/bell-switch.json',
  },
  {
    key: 'keys-chapter-1-attic-lift',
    label: 'Keys Chapter 1 - Attic Lift',
    path: 'assets/tilemaps/keys/chapter-1/attic-lift.json',
  },
] as const;

const CHAPTER_1_SOURCES: KeysTiledLevelSource[] = [
  {
    index: 1,
    assetKey: KEYS_CHAPTER_1_TILEMAPS[0].key,
    mapData: grimPorchMap as TiledMapData,
    rankingTargets: {
      goldTimeMs: 30000,
      silverTimeMs: 50000,
      goldMaxDeaths: 0,
      silverMaxDeaths: 1,
      goldMinLivesRemaining: 5,
      silverMinLivesRemaining: 4,
    },
  },
  {
    index: 2,
    assetKey: KEYS_CHAPTER_1_TILEMAPS[1].key,
    mapData: spikedHallMap as TiledMapData,
    rankingTargets: {
      goldTimeMs: 38000,
      silverTimeMs: 60000,
      goldMaxDeaths: 0,
      silverMaxDeaths: 1,
      goldMinLivesRemaining: 5,
      silverMinLivesRemaining: 4,
    },
  },
  {
    index: 3,
    assetKey: KEYS_CHAPTER_1_TILEMAPS[2].key,
    mapData: bellSwitchMap as TiledMapData,
    rankingTargets: {
      goldTimeMs: 45000,
      silverTimeMs: 70000,
      goldMaxDeaths: 0,
      silverMaxDeaths: 1,
      goldMinLivesRemaining: 5,
      silverMinLivesRemaining: 4,
    },
  },
  {
    index: 4,
    assetKey: KEYS_CHAPTER_1_TILEMAPS[3].key,
    mapData: atticLiftMap as TiledMapData,
    rankingTargets: {
      goldTimeMs: 52000,
      silverTimeMs: 80000,
      goldMaxDeaths: 0,
      silverMaxDeaths: 1,
      goldMinLivesRemaining: 5,
      silverMinLivesRemaining: 4,
    },
  },
];

export const KEYS_CHAPTER_1_LEVELS = CHAPTER_1_SOURCES.map((source) => parseKeysTiledLevel(source));

export function parseKeysTiledLevel(source: KeysTiledLevelSource): LevelDefinition {
  const { assetKey, index, mapData, rankingTargets } = source;
  const levelId = getRequiredMapStringProperty(mapData, 'levelId');
  const levelName = getRequiredMapStringProperty(mapData, 'levelName');
  const levelHint = getRequiredMapStringProperty(mapData, 'levelHint');
  const backgroundColor = getRequiredMapStringProperty(mapData, 'backgroundColor');
  const spawnObject = getSingleObject(mapData, 'spawn');
  const exitObject = getSingleObject(mapData, 'exit');

  return {
    id: levelId,
    index,
    name: levelName,
    hint: levelHint,
    authoring: 'tiled',
    chapterId: getOptionalMapStringProperty(mapData, 'chapterId') ?? CHAPTER_ID,
    chapterLabel: getOptionalMapStringProperty(mapData, 'chapterLabel') ?? CHAPTER_LABEL,
    world: {
      width: mapData.width * mapData.tilewidth,
      height: mapData.height * mapData.tileheight,
    },
    backgroundColor,
    tilemap: {
      assetKey,
      tilesetName: TILESET_NAME,
      tilesetImageKey: TILESET_IMAGE_KEY,
    },
    rankingTargets,
    spawn: normalizeSpawnPoint(spawnObject),
    platforms: getObjects(mapData, 'platforms').map(normalizeRectEntity),
    hazards: getObjects(mapData, 'hazards').map(normalizeRectEntity),
    switches: getObjects(mapData, 'switches').map(normalizeSwitch),
    doors: getObjects(mapData, 'doors').map(normalizeDoor),
    keys: getObjects(mapData, 'keys').map(normalizeKey),
    checkpoints: getObjects(mapData, 'checkpoints').map(normalizeCheckpoint),
    collectibles: getObjects(mapData, 'collectibles').map(normalizeCollectible),
    secrets: getObjects(mapData, 'secrets').map(normalizeSecret),
    boxes: getObjects(mapData, 'boxes').map(normalizeRectEntity),
    exit: normalizeRectEntity(exitObject),
  };
}

function normalizeRectEntity(object: TiledObject): RectEntityDefinition {
  const width = Math.max(0, Math.trunc(object.width ?? 0));
  const height = Math.max(0, Math.trunc(object.height ?? 0));

  return {
    x: Math.round(object.x + width / 2),
    y: Math.round(object.y + height / 2),
    width,
    height,
  };
}

function normalizeSpawnPoint(object: TiledObject): SpawnPoint {
  if (object.point) {
    return {
      x: Math.round(object.x),
      y: Math.round(object.y),
    };
  }

  const width = Math.max(0, Math.trunc(object.width ?? 0));
  const height = Math.max(0, Math.trunc(object.height ?? 0));

  return {
    x: Math.round(object.x + width / 2),
    y: Math.round(object.y + height / 2),
  };
}

function normalizeSwitch(object: TiledObject): SwitchDefinition {
  return {
    id: getRequiredObjectStringProperty(object, 'id', 'switches'),
    ...normalizeRectEntity(object),
  };
}

function normalizeDoor(object: TiledObject): DoorDefinition {
  const keyId = getOptionalObjectStringProperty(object, 'keyId');
  const switchId = getOptionalObjectStringProperty(object, 'switchId');

  if (!keyId && !switchId) {
    throw new Error('Door objects must declare either keyId or switchId.');
  }

  return {
    id: getRequiredObjectStringProperty(object, 'id', 'doors'),
    keyId: keyId ?? undefined,
    switchId: switchId ?? undefined,
    ...normalizeRectEntity(object),
  };
}

function normalizeKey(object: TiledObject): KeyDefinition {
  return {
    id: getRequiredObjectStringProperty(object, 'id', 'keys'),
    ...normalizeRectEntity(object),
  };
}

function normalizeCheckpoint(object: TiledObject): CheckpointDefinition {
  return {
    id: getRequiredObjectStringProperty(object, 'id', 'checkpoints'),
    ...normalizeRectEntity(object),
  };
}

function normalizeCollectible(object: TiledObject): CollectibleDefinition {
  return {
    id: getRequiredObjectStringProperty(object, 'id', 'collectibles'),
    ...normalizeRectEntity(object),
  };
}

function normalizeSecret(object: TiledObject): SecretDefinition {
  return {
    id: getRequiredObjectStringProperty(object, 'id', 'secrets'),
    ...normalizeRectEntity(object),
  };
}

function getSingleObject(mapData: TiledMapData, layerName: string): TiledObject {
  const objects = getObjects(mapData, layerName);

  if (objects.length !== 1) {
    throw new Error(`Layer "${layerName}" must contain exactly one object.`);
  }

  return objects[0];
}

function getObjects(mapData: TiledMapData, layerName: string): TiledObject[] {
  const layer = mapData.layers.find(
    (candidate): candidate is TiledObjectLayer =>
      candidate.type === 'objectgroup' && candidate.name === layerName,
  );

  if (!layer) {
    if (
      layerName === 'hazards'
      || layerName === 'switches'
      || layerName === 'checkpoints'
      || layerName === 'collectibles'
      || layerName === 'secrets'
      || layerName === 'boxes'
    ) {
      return [];
    }

    throw new Error(`Layer "${layerName}" is required.`);
  }

  return layer.objects;
}

function getRequiredMapStringProperty(mapData: TiledMapData, propertyName: string): string {
  const value = getOptionalMapStringProperty(mapData, propertyName);

  if (!value) {
    throw new Error(`Map property "${propertyName}" is required.`);
  }

  return value;
}

function getOptionalMapStringProperty(mapData: TiledMapData, propertyName: string): string | null {
  return getStringProperty(mapData.properties, propertyName);
}

function getRequiredObjectStringProperty(
  object: TiledObject,
  propertyName: string,
  layerName: string,
): string {
  const value = getOptionalObjectStringProperty(object, propertyName);

  if (!value) {
    throw new Error(`Objects in layer "${layerName}" must declare property "${propertyName}".`);
  }

  return value;
}

function getOptionalObjectStringProperty(object: TiledObject, propertyName: string): string | null {
  return getStringProperty(object.properties, propertyName);
}

function getStringProperty(
  properties: TiledProperty[] | undefined,
  propertyName: string,
): string | null {
  const property = properties?.find((candidate) => candidate.name === propertyName);

  return typeof property?.value === 'string' && property.value.trim().length > 0
    ? property.value
    : null;
}
