import { describe, expect, it } from 'vitest';

import { ADVENTURE_INTERACTABLES } from './adventureData';
import {
  canAdventureInteractableShowPrompt,
  getAdventureInteractableStyle,
  resolveAdventureInteraction,
} from './adventureInteractable';

const weaponRack = ADVENTURE_INTERACTABLES.find((definition) => definition.id === 'quartermaster-rack')!;
const shrine = ADVENTURE_INTERACTABLES.find((definition) => definition.id === 'moon-shrine')!;
const obelisk = ADVENTURE_INTERACTABLES.find((definition) => definition.id === 'ancient-obelisk')!;

describe('adventureInteractable', () => {
  it('derives runtime style from kind and used state', () => {
    expect(getAdventureInteractableStyle('weapon-rack', false)).toEqual({
      fillColor: 0xb88a52,
      fillAlpha: 0.95,
    });
    expect(getAdventureInteractableStyle('shrine', true)).toEqual({
      fillColor: 0x3f4f63,
      fillAlpha: 0.55,
    });
    expect(getAdventureInteractableStyle('obelisk', false)).toEqual({
      fillColor: 0x8e6be0,
      fillAlpha: 0.95,
    });
  });

  it('shows prompts only for interactables that are still actionable', () => {
    expect(canAdventureInteractableShowPrompt(weaponRack, false)).toBe(true);
    expect(canAdventureInteractableShowPrompt(weaponRack, true)).toBe(false);
    expect(canAdventureInteractableShowPrompt(shrine, true)).toBe(false);
    expect(canAdventureInteractableShowPrompt(obelisk, false)).toBe(true);
  });

  it('resolves weapon rack upgrades for the active class', () => {
    const result = resolveAdventureInteraction(weaponRack, {
      classId: 'sorcerer',
      bossDefeated: false,
      victory: false,
      used: false,
    });

    expect(result.kind).toBe('weapon-upgrade');
    if (result.kind !== 'weapon-upgrade') {
      return;
    }

    expect(result.consumeInteractable).toBe(true);
    expect(result.resumePointId).toBe('quartermaster-rack');
    expect(result.upgrade.name).toBe('Novice Wand');
    expect(result.durationMs).toBe(2200);
  });

  it('resolves shrine and obelisk interactions with the expected outcomes', () => {
    const shrineResult = resolveAdventureInteraction(shrine, {
      classId: 'warrior',
      bossDefeated: false,
      victory: false,
      used: false,
    });
    const blockedObelisk = resolveAdventureInteraction(obelisk, {
      classId: 'warrior',
      bossDefeated: false,
      victory: false,
      used: false,
    });
    const clearObelisk = resolveAdventureInteraction(obelisk, {
      classId: 'warrior',
      bossDefeated: true,
      victory: false,
      used: false,
    });

    expect(shrineResult.kind).toBe('shrine');
    expect(blockedObelisk.kind).toBe('blocked');
    expect(clearObelisk.kind).toBe('victory');
  });
});
