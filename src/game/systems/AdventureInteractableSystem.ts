import Phaser from 'phaser';

import { ADVENTURE_INTERACTABLES } from '../adventure/adventureData';
import {
  canAdventureInteractableShowPrompt,
  getAdventureInteractableStyle,
  resolveAdventureInteraction,
  type AdventureInteractionContext,
  type AdventureInteractionResult,
} from '../adventure/adventureInteractable';
import type { AdventureInteractableDefinition } from '../adventure/types';

interface AdventureInteractableRuntime {
  definition: AdventureInteractableDefinition;
  rectangle: Phaser.GameObjects.Rectangle;
  used: boolean;
}

export interface AdventureInteractableProgressSnapshot {
  id: string;
  kind: AdventureInteractableDefinition['kind'];
  used: boolean;
}

export class AdventureInteractableSystem {
  private readonly interactables: AdventureInteractableRuntime[];

  constructor(private readonly scene: Phaser.Scene) {
    this.interactables = ADVENTURE_INTERACTABLES.map((definition) => this.createInteractable(definition));
  }

  restoreUsed(usedInteractableIds: Set<string>): void {
    for (const interactable of this.interactables) {
      interactable.used = usedInteractableIds.has(interactable.definition.id);
      this.syncInteractableStyle(interactable);
    }
  }

  getProgressSnapshot(): AdventureInteractableProgressSnapshot[] {
    return this.interactables.map((interactable) => ({
      id: interactable.definition.id,
      kind: interactable.definition.kind,
      used: interactable.used,
    }));
  }

  getPromptLabel(playerX: number, playerY: number): string | null {
    const interactable = this.getClosestInteractable(playerX, playerY);

    if (!interactable) {
      return null;
    }

    return canAdventureInteractableShowPrompt(interactable.definition, interactable.used)
      ? interactable.definition.label
      : null;
  }

  interact(
    playerX: number,
    playerY: number,
    context: AdventureInteractionContext,
  ): AdventureInteractionResult {
    const interactable = this.getClosestInteractable(playerX, playerY);

    if (!interactable) {
      return { kind: 'none', consumeInteractable: false };
    }

    const result = resolveAdventureInteraction(interactable.definition, {
      ...context,
      used: interactable.used,
    });

    if (result.consumeInteractable) {
      interactable.used = true;
      this.syncInteractableStyle(interactable);
    }

    return result;
  }

  private createInteractable(
    definition: AdventureInteractableDefinition,
  ): AdventureInteractableRuntime {
    const style = getAdventureInteractableStyle(definition.kind, false);
    const rectangle = this.scene.add
      .rectangle(definition.x, definition.y, definition.width, definition.height, style.fillColor, style.fillAlpha)
      .setStrokeStyle(3, 0xf4ecde, 0.18)
      .setDepth(6);

    this.scene.physics.add.existing(rectangle, true);

    return {
      definition,
      rectangle,
      used: false,
    };
  }

  private getClosestInteractable(
    playerX: number,
    playerY: number,
  ): AdventureInteractableRuntime | null {
    let closest: AdventureInteractableRuntime | null = null;
    let closestDistance = 86;

    for (const interactable of this.interactables) {
      const distance = Phaser.Math.Distance.Between(
        playerX,
        playerY,
        interactable.rectangle.x,
        interactable.rectangle.y,
      );

      if (distance < closestDistance) {
        closest = interactable;
        closestDistance = distance;
      }
    }

    return closest;
  }

  private syncInteractableStyle(interactable: AdventureInteractableRuntime): void {
    const style = getAdventureInteractableStyle(interactable.definition.kind, interactable.used);
    interactable.rectangle.setFillStyle(style.fillColor, style.fillAlpha);
  }
}
