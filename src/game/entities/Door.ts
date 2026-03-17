import Phaser from 'phaser';

import type { DoorDefinition } from '../types/level';

export class Door extends Phaser.Physics.Arcade.Sprite {
  readonly doorId: string;
  readonly switchId?: string;
  readonly keyId?: string;
  private readonly defaultOpen: boolean;
  private open = false;

  constructor(scene: Phaser.Scene, definition: DoorDefinition) {
    super(
      scene,
      definition.x,
      definition.y,
      definition.initiallyOpen ? 'door-open' : 'door-closed',
    );

    this.doorId = definition.id;
    this.switchId = definition.switchId;
    this.keyId = definition.keyId;
    this.defaultOpen = definition.initiallyOpen ?? false;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.moves = false;
    body.setSize(definition.width, definition.height, true);

    this.setDisplaySize(definition.width, definition.height);
    this.setDepth(4);
    this.setOpen(this.defaultOpen);
  }

  get isOpen(): boolean {
    return this.open;
  }

  shouldBeOpen(activeSwitches: Set<string>, collectedKeys: Set<string>): boolean {
    if (!this.switchId && !this.keyId) {
      return this.defaultOpen;
    }

    const switchReady = this.switchId ? activeSwitches.has(this.switchId) : true;
    const keyReady = this.keyId ? collectedKeys.has(this.keyId) : true;
    return switchReady && keyReady;
  }

  setOpen(isOpen: boolean): void {
    this.open = isOpen;

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = !isOpen;

    this.setAlpha(isOpen ? 0.4 : 1);
    this.setTexture(isOpen ? 'door-open' : 'door-closed');
  }
}
