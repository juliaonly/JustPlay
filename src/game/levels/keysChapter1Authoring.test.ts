import { describe, expect, it } from 'vitest';

import { parseKeysTiledLevel } from './keysChapter1Authoring';

type KeysTiledLevelSource = Parameters<typeof parseKeysTiledLevel>[0];

function createBaseSource(): KeysTiledLevelSource {
  return {
    index: 1,
    assetKey: 'keys-chapter-1-test',
    mapData: {
      width: 12,
      height: 8,
      tilewidth: 40,
      tileheight: 40,
      properties: [
        { name: 'levelId', value: 'test-foyer' },
        { name: 'levelName', value: 'Test Foyer' },
        { name: 'levelHint', value: 'Claim the key, open the door, and leave.' },
        { name: 'backgroundColor', value: '#100b13' },
        { name: 'chapterId', value: 'chapter-1' },
        { name: 'chapterLabel', value: 'Chapter I - Foyer of Ash' },
      ],
      layers: [
        {
          type: 'tilelayer',
          name: 'floor',
          data: new Array(96).fill(1),
        },
        {
          type: 'objectgroup',
          name: 'spawn',
          objects: [{ id: 1, x: 80, y: 280, point: true }],
        },
        {
          type: 'objectgroup',
          name: 'platforms',
          objects: [{ id: 2, x: 40, y: 320, width: 160, height: 20 }],
        },
        {
          type: 'objectgroup',
          name: 'hazards',
          objects: [],
        },
        {
          type: 'objectgroup',
          name: 'switches',
          objects: [],
        },
        {
          type: 'objectgroup',
          name: 'doors',
          objects: [
            {
              id: 3,
              x: 320,
              y: 160,
              width: 40,
              height: 120,
              properties: [
                { name: 'id', value: 'door-a' },
                { name: 'keyId', value: 'amber-key' },
              ],
            },
          ],
        },
        {
          type: 'objectgroup',
          name: 'keys',
          objects: [
            {
              id: 4,
              x: 220,
              y: 200,
              width: 24,
              height: 24,
              properties: [{ name: 'id', value: 'amber-key' }],
            },
          ],
        },
        {
          type: 'objectgroup',
          name: 'checkpoints',
          objects: [],
        },
        {
          type: 'objectgroup',
          name: 'collectibles',
          objects: [
            {
              id: 6,
              x: 120,
              y: 180,
              width: 24,
              height: 24,
              properties: [{ name: 'id', value: 'lantern-relic' }],
            },
          ],
        },
        {
          type: 'objectgroup',
          name: 'secrets',
          objects: [
            {
              id: 7,
              x: 300,
              y: 160,
              width: 80,
              height: 60,
              properties: [{ name: 'id', value: 'chimney-gap' }],
            },
          ],
        },
        {
          type: 'objectgroup',
          name: 'boxes',
          objects: [],
        },
        {
          type: 'objectgroup',
          name: 'exit',
          objects: [{ id: 8, x: 420, y: 200, width: 40, height: 80 }],
        },
      ],
    },
  };
}

function cloneSource(source: KeysTiledLevelSource): KeysTiledLevelSource {
  return JSON.parse(JSON.stringify(source)) as KeysTiledLevelSource;
}

describe('parseKeysTiledLevel', () => {
  it('normalizes a valid Tiled map into a runtime LevelDefinition', () => {
    const level = parseKeysTiledLevel(createBaseSource());

    expect(level).toMatchObject({
      id: 'test-foyer',
      index: 1,
      name: 'Test Foyer',
      hint: 'Claim the key, open the door, and leave.',
      authoring: 'tiled',
      chapterId: 'chapter-1',
      chapterLabel: 'Chapter I - Foyer of Ash',
      backgroundColor: '#100b13',
      world: {
        width: 480,
        height: 320,
      },
      tilemap: {
        assetKey: 'keys-chapter-1-test',
        tilesetName: 'keys-chapter-floor',
        tilesetImageKey: 'tileset-keys-chapter-floor',
      },
      spawn: {
        x: 80,
        y: 280,
      },
      platforms: [{ x: 120, y: 330, width: 160, height: 20 }],
      hazards: [],
      switches: [],
      doors: [{ id: 'door-a', keyId: 'amber-key', x: 340, y: 220, width: 40, height: 120 }],
      keys: [{ id: 'amber-key', x: 232, y: 212, width: 24, height: 24 }],
      checkpoints: [],
      collectibles: [{ id: 'lantern-relic', x: 132, y: 192, width: 24, height: 24 }],
      secrets: [{ id: 'chimney-gap', x: 340, y: 190, width: 80, height: 60 }],
      boxes: [],
      exit: { x: 440, y: 240, width: 40, height: 80 },
    });
  });

  it('fails explicitly when the map is missing its spawn layer', () => {
    const source = cloneSource(createBaseSource());
    source.mapData.layers = source.mapData.layers.filter((layer) => layer.name !== 'spawn');

    expect(() => parseKeysTiledLevel(source)).toThrow('Layer "spawn" is required.');
  });

  it('fails when a door does not declare either keyId or switchId', () => {
    const source = cloneSource(createBaseSource());
    const doorsLayer = source.mapData.layers.find((layer) => layer.name === 'doors');

    if (!doorsLayer || doorsLayer.type !== 'objectgroup') {
      throw new Error('Doors layer fixture is missing.');
    }

    doorsLayer.objects[0].properties = [{ name: 'id', value: 'door-a' }];

    expect(() => parseKeysTiledLevel(source)).toThrow(
      'Door objects must declare either keyId or switchId.',
    );
  });

  it('accepts optional layers when they are present but empty', () => {
    const source = createBaseSource();
    const level = parseKeysTiledLevel(source);

    expect(level.hazards).toEqual([]);
    expect(level.switches).toEqual([]);
    expect(level.checkpoints).toEqual([]);
    expect(level.collectibles).toHaveLength(1);
    expect(level.secrets).toHaveLength(1);
    expect(level.boxes).toEqual([]);
  });
});
