import { describe, expect, it } from 'vitest';

import {
  resolveAdventureAttributeChoice,
  resolveAdventureMovementDirection,
} from './adventureInputLogic';

describe('adventureInput', () => {
  it('resolves normalized movement direction from input intent', () => {
    expect(
      resolveAdventureMovementDirection({
        up: false,
        down: false,
        left: false,
        right: false,
      }),
    ).toEqual({ x: 0, y: 0 });

    expect(
      resolveAdventureMovementDirection({
        up: true,
        down: false,
        left: false,
        right: true,
      }),
    ).toMatchObject({
      x: expect.closeTo(Math.SQRT1_2, 10),
      y: expect.closeTo(-Math.SQRT1_2, 10),
    });
  });

  it('resolves attribute spend priority deterministically', () => {
    expect(
      resolveAdventureAttributeChoice({
        strength: false,
        dexterity: false,
        intelligence: false,
        vitality: false,
      }),
    ).toBeNull();

    expect(
      resolveAdventureAttributeChoice({
        strength: false,
        dexterity: true,
        intelligence: true,
        vitality: true,
      }),
    ).toBe('dexterity');

    expect(
      resolveAdventureAttributeChoice({
        strength: true,
        dexterity: true,
        intelligence: true,
        vitality: true,
      }),
    ).toBe('strength');
  });
});
