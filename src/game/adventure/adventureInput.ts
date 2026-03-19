import Phaser from 'phaser';

import type { AdventureAttributeKey } from './types';
import {
  resolveAdventureAttributeChoice,
  resolveAdventureMovementDirection,
} from './adventureInputLogic';

interface MovementStateKey {
  readonly isDown: boolean;
}

export class AdventureInputController {
  private readonly movementKeys: {
    up: MovementStateKey;
    down: MovementStateKey;
    left: MovementStateKey;
    right: MovementStateKey;
  };

  private readonly attackKey: Phaser.Input.Keyboard.Key;
  private readonly skillKey: Phaser.Input.Keyboard.Key;
  private readonly interactKey: Phaser.Input.Keyboard.Key;
  private readonly confirmKey: Phaser.Input.Keyboard.Key;
  private readonly hubKey: Phaser.Input.Keyboard.Key;
  private readonly attributeKeys: Record<AdventureAttributeKey, Phaser.Input.Keyboard.Key>;

  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard;

    if (!keyboard) {
      throw new Error('Keyboard input is required for the adventure prototype.');
    }

    const cursors = keyboard.createCursorKeys();
    const upKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    const downKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    const leftKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    const rightKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);

    this.movementKeys = {
      up: this.wrapMovementKey(upKey, cursors.up),
      down: this.wrapMovementKey(downKey, cursors.down),
      left: this.wrapMovementKey(leftKey, cursors.left),
      right: this.wrapMovementKey(rightKey, cursors.right),
    };

    this.attackKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J);
    this.skillKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    this.interactKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.confirmKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.hubKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.attributeKeys = {
      strength: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      dexterity: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      intelligence: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      vitality: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
    };
  }

  getMovementDirection(): Phaser.Math.Vector2 {
    const direction = resolveAdventureMovementDirection({
      up: this.movementKeys.up.isDown,
      down: this.movementKeys.down.isDown,
      left: this.movementKeys.left.isDown,
      right: this.movementKeys.right.isDown,
    });

    return new Phaser.Math.Vector2(direction.x, direction.y);
  }

  consumeAttack(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.attackKey);
  }

  consumeSkill(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.skillKey);
  }

  consumeInteract(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.interactKey);
  }

  consumeConfirm(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.confirmKey);
  }

  consumeHub(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.hubKey);
  }

  consumeAttributeChoice(): AdventureAttributeKey | null {
    return resolveAdventureAttributeChoice({
      strength: Phaser.Input.Keyboard.JustDown(this.attributeKeys.strength),
      dexterity: Phaser.Input.Keyboard.JustDown(this.attributeKeys.dexterity),
      intelligence: Phaser.Input.Keyboard.JustDown(this.attributeKeys.intelligence),
      vitality: Phaser.Input.Keyboard.JustDown(this.attributeKeys.vitality),
    });
  }

  private wrapMovementKey(
    primary: Phaser.Input.Keyboard.Key,
    secondary: Phaser.Input.Keyboard.Key,
  ): MovementStateKey {
    return {
      get isDown() {
        return primary.isDown || secondary.isDown;
      },
    };
  }
}
