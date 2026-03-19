import Phaser from 'phaser';

import {
  ADVENTURE_DEFAULT_RESUME_POINT,
  ADVENTURE_VICTORY_RESUME_POINT,
} from '../adventure/adventureConfig';
import { AdventureHud } from '../adventure/AdventureHud';
import {
  ADVENTURE_CLASSES,
  ADVENTURE_WALLS,
  ADVENTURE_WORLD,
} from '../adventure/adventureData';
import type { AdventureInteractionResult } from '../adventure/adventureInteractable';
import {
  buildAdventureCampaignSave,
  resolveAdventureRestoredRunState,
  resolveAdventureResumePoint,
  resolveAdventureSceneState,
  type AdventureSceneInitData,
} from '../adventure/adventureProgress';
import {
  buildAdventurePromptText,
  getAdventureIntroMessage,
} from '../adventure/adventurePresentation';
import {
  AdventureInputController,
} from '../adventure/adventureInput';
import {
  allocateAdventureAttributePoint,
  applyAdventureExperienceGain,
  applyAdventureWeaponUpgrade,
  calculateAdventureAttackDamage,
  calculateAdventureSkillDamage,
  createAdventurePlayerState,
  getAdventureMoveSpeed,
  restoreAdventurePlayerResources,
} from '../adventure/adventurePlayerState';
import {
  getAdventureTerminalSceneKey,
  getAdventureTransitionState,
  isAdventureTerminalState,
} from '../adventure/adventureSceneFlow';
import type {
  AdventureAttributeKey,
  AdventureClassId,
  AdventurePlayerState,
} from '../adventure/types';
import { profileSaveSystem, statsStore } from '../core/gameServices';
import type { AdventureCampaignSave, AdventureRunStatus } from '../core/ProfileSaveSystem';
import { SCENE_KEYS } from '../core/sceneKeys';
import {
  AdventureEnemySystem,
  type AdventureEnemyDefeatEvent,
} from '../systems/AdventureEnemySystem';
import { AdventureInteractableSystem } from '../systems/AdventureInteractableSystem';
import { AdventureProjectileSystem } from '../systems/AdventureProjectileSystem';

export class AdventureGameScene extends Phaser.Scene {
  private classId: AdventureClassId = 'warrior';
  private loadedAdventureProgress: AdventureCampaignSave | null = null;
  private resumingSavedRun = false;
  private currentResumePointId = ADVENTURE_DEFAULT_RESUME_POINT;
  private pendingPersistStatus: AdventureRunStatus = 'active';
  private restoreResourcesOnPersist = false;
  private playerState!: AdventurePlayerState;
  private player!: Phaser.GameObjects.Arc;
  private playerBody!: Phaser.Physics.Arcade.Body;
  private inputController!: AdventureInputController;
  private projectileSystem!: AdventureProjectileSystem;
  private enemySystem!: AdventureEnemySystem;
  private interactableSystem!: AdventureInteractableSystem;
  private lastMoveDirection = new Phaser.Math.Vector2(1, 0);
  private lastAttackAt = 0;
  private lastSkillAt = 0;
  private walls: Phaser.GameObjects.Rectangle[] = [];
  private hud!: AdventureHud;
  private playerDead = false;
  private victory = false;
  private bossDefeated = false;

  constructor() {
    super(SCENE_KEYS.ADVENTURE_GAME);
  }

  init(data: AdventureSceneInitData = {}): void {
    const savedAdventure = profileSaveSystem.getActiveProfile().adventure;
    const resolvedState = resolveAdventureSceneState(data, savedAdventure);

    this.resumingSavedRun = resolvedState.resumingSavedRun;
    this.loadedAdventureProgress = resolvedState.loadedAdventureProgress;
    this.classId = resolvedState.classId;
    this.currentResumePointId = resolvedState.currentResumePointId;
    this.pendingPersistStatus = 'active';
    this.restoreResourcesOnPersist = false;
    this.playerDead = false;
    this.victory = false;
    this.bossDefeated = false;
    this.lastAttackAt = 0;
    this.lastSkillAt = 0;
    this.lastMoveDirection = new Phaser.Math.Vector2(1, 0);
    this.walls = [];
  }

  create(): void {
    statsStore.recordSceneVisit(SCENE_KEYS.ADVENTURE_GAME);

    if (!this.resumingSavedRun) {
      statsStore.recordAdventureRunStart();
    }

    this.cameras.main.setBackgroundColor('#0a0f14');
    this.physics.world.setBounds(0, 0, ADVENTURE_WORLD.width, ADVENTURE_WORLD.height);

    this.createBackdrop();
    this.createWalls();
    this.createPlayer();
    this.createEnemies();
    this.createInteractables();
    this.restorePersistedRunState();
    this.createHud();
    this.configureCamera();
    this.configureInput();
    this.projectileSystem = new AdventureProjectileSystem(this);

    this.hud.showMessage(
      getAdventureIntroMessage(this.resumingSavedRun, this.currentResumePointId),
      4200,
      this.time.now,
    );

    this.persistAdventureProgress('active', {
      freshStart: !this.resumingSavedRun,
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.persistAdventureProgress(this.pendingPersistStatus, {
        reviveAtCheckpoint: this.restoreResourcesOnPersist,
      });
      this.projectileSystem?.destroyAll();
    });
  }

  update(time: number, delta: number): void {
    if (this.inputController.consumeHub()) {
      this.transitionToScene(SCENE_KEYS.MAIN_MENU);
      return;
    }

    if (isAdventureTerminalState(this.playerDead, this.victory)) {
      this.playerBody.setVelocity(0, 0);

      if (this.inputController.consumeConfirm()) {
        this.transitionToScene(getAdventureTerminalSceneKey(this.victory));
      }

      this.updateHud();
      return;
    }

    this.handleMovement();
    this.handleAttributeSpend();
    this.handleAttack(time);
    this.handleSkill(time);
    this.handleInteraction();
    this.enemySystem.update(time, (event) => {
      this.applyDamageToPlayer(event.damage, event.sourceX, event.sourceY);
      this.showPulse(event.sourceX, event.sourceY, event.pulseRadius, 0xc24a54);
    });
    this.projectileSystem.update(time, this.enemySystem.getEnemies(), (enemy, projectile) => {
      const defeatEvent = this.enemySystem.damageEnemy(enemy, projectile.damage);
      this.showPulse(projectile.circle.x, projectile.circle.y, projectile.radius + 10, 0x94b5ff);

      if (defeatEvent) {
        this.handleEnemyDefeat(defeatEvent);
      }
    });
    this.regenerateMana(delta);
    this.updateHud();
  }

  private createBackdrop(): void {
    this.add
      .rectangle(
        ADVENTURE_WORLD.width / 2,
        ADVENTURE_WORLD.height / 2,
        ADVENTURE_WORLD.width,
        ADVENTURE_WORLD.height,
        0x0d141b,
      )
      .setDepth(-20);

    this.add.circle(430, 260, 130, 0x2c4358, 0.18).setDepth(-19);
    this.add.circle(2360, 340, 160, 0x47324f, 0.18).setDepth(-19);

    for (let x = 0; x <= ADVENTURE_WORLD.width; x += 140) {
      this.add
        .rectangle(x, ADVENTURE_WORLD.height / 2, 2, ADVENTURE_WORLD.height, 0x121c24, 0.35)
        .setDepth(-18);
    }

    for (let y = 0; y <= ADVENTURE_WORLD.height; y += 140) {
      this.add
        .rectangle(ADVENTURE_WORLD.width / 2, y, ADVENTURE_WORLD.width, 2, 0x121c24, 0.35)
        .setDepth(-18);
    }
  }

  private createWalls(): void {
    for (const wallDefinition of ADVENTURE_WALLS) {
      const wall = this.add
        .rectangle(
          wallDefinition.x,
          wallDefinition.y,
          wallDefinition.width,
          wallDefinition.height,
          0x1b2631,
          1,
        )
        .setStrokeStyle(2, 0x5e7489, 0.24)
        .setDepth(-2);

      this.physics.add.existing(wall, true);
      this.walls.push(wall);
    }
  }

  private createPlayer(): void {
    const classTemplate = ADVENTURE_CLASSES[this.classId];
    this.playerState = createAdventurePlayerState(this.classId, this.loadedAdventureProgress);

    const spawnPoint = resolveAdventureResumePoint(this.currentResumePointId);
    this.player = this.add.circle(spawnPoint.x, spawnPoint.y, 22, classTemplate.tint, 1);
    this.player.setStrokeStyle(4, 0xf4ecde, 0.22);
    this.player.setDepth(10);

    this.physics.add.existing(this.player);
    this.playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    this.playerBody.setCircle(22);
    this.playerBody.setAllowGravity(false);
    this.playerBody.setCollideWorldBounds(true);
    this.playerBody.setDrag(850, 850);
    this.playerBody.setMaxVelocity(classTemplate.moveSpeed, classTemplate.moveSpeed);

    for (const wall of this.walls) {
      this.physics.add.collider(this.player, wall);
    }
  }

  private createEnemies(): void {
    this.enemySystem = new AdventureEnemySystem(this, this.player, this.walls);
  }

  private createInteractables(): void {
    this.interactableSystem = new AdventureInteractableSystem(this);
  }

  private restorePersistedRunState(): void {
    const restoredState = resolveAdventureRestoredRunState(this.loadedAdventureProgress);
    this.currentResumePointId = restoredState.currentResumePointId;

    const defeatedEnemyIds = new Set(restoredState.defeatedEnemyIds);
    this.enemySystem.restoreDefeated(defeatedEnemyIds);
    this.interactableSystem.restoreUsed(new Set(restoredState.usedInteractableIds));

    this.bossDefeated = restoredState.bossDefeated;
    this.victory = restoredState.victory;
  }

  private configureCamera(): void {
    this.cameras.main.setBounds(0, 0, ADVENTURE_WORLD.width, ADVENTURE_WORLD.height);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setDeadzone(140, 90);
  }

  private configureInput(): void {
    this.inputController = new AdventureInputController(this);
  }

  private createHud(): void {
    this.hud = new AdventureHud(this, this.classId);
  }

  private handleMovement(): void {
    const direction = this.inputController.getMovementDirection();

    if (direction.lengthSq() > 0) {
      this.lastMoveDirection.copy(direction);
    }

    const speed = getAdventureMoveSpeed(this.playerState);
    this.playerBody.setVelocity(direction.x * speed, direction.y * speed);
  }

  private handleAttributeSpend(): void {
    if (this.playerState.attributePoints <= 0) {
      return;
    }

    const attributeChoice = this.inputController.consumeAttributeChoice();

    if (attributeChoice) {
      this.allocatePoint(attributeChoice);
    }
  }

  private handleAttack(time: number): void {
    const classTemplate = ADVENTURE_CLASSES[this.classId];

    if (!this.inputController.consumeAttack()) {
      return;
    }

    if (time - this.lastAttackAt < classTemplate.attackCooldown) {
      return;
    }

    this.lastAttackAt = time;
    const attackDamage = calculateAdventureAttackDamage(this.playerState);

    if (this.classId === 'warrior') {
      this.performWarriorStrike(attackDamage, classTemplate.attackRange, 0xffbe86);
      return;
    }

    this.projectileSystem.spawn(this.player.x, this.player.y, {
      direction: this.lastMoveDirection.clone(),
      damage: attackDamage,
      speed: 640,
      lifetimeMs: 1050,
      color: 0x9cb9ff,
      radius: 10,
    });
    this.showPulse(
      this.player.x + this.lastMoveDirection.x * 26,
      this.player.y + this.lastMoveDirection.y * 26,
      20,
      0x8ba6ff,
    );
  }

  private handleSkill(time: number): void {
    const classTemplate = ADVENTURE_CLASSES[this.classId];

    if (!this.inputController.consumeSkill()) {
      return;
    }

    if (time - this.lastSkillAt < classTemplate.skillCooldown) {
      return;
    }

    if (this.playerState.mana < classTemplate.skillManaCost) {
      this.showMessage('Not enough mana for your skill.', 1600);
      return;
    }

    this.lastSkillAt = time;
    this.playerState.mana = Math.max(0, this.playerState.mana - classTemplate.skillManaCost);
    const skillDamage = calculateAdventureSkillDamage(this.playerState);

    if (this.classId === 'warrior') {
      this.performWarriorStrike(skillDamage, 126, 0xe7a466, true);
      return;
    }

    const baseAngle = Math.atan2(this.lastMoveDirection.y, this.lastMoveDirection.x);
    [-0.25, 0, 0.25].forEach((offset) => {
      const direction = new Phaser.Math.Vector2(
        Math.cos(baseAngle + offset),
        Math.sin(baseAngle + offset),
      );
      this.projectileSystem.spawn(this.player.x, this.player.y, {
        direction,
        damage: skillDamage,
        speed: 720,
        lifetimeMs: 1300,
        color: 0xdab2ff,
        radius: 14,
      });
    });
    this.showPulse(this.player.x, this.player.y, 42, 0x9a7bf7);
  }

  private handleInteraction(): void {
    this.hud.setPrompt(
      buildAdventurePromptText(this.interactableSystem.getPromptLabel(this.player.x, this.player.y)),
    );

    if (!this.inputController.consumeInteract()) {
      return;
    }

    const interactionResult = this.interactableSystem.interact(this.player.x, this.player.y, {
      classId: this.classId,
      bossDefeated: this.bossDefeated,
      victory: this.victory,
    });

    this.handleInteractionResult(interactionResult);
  }

  private regenerateMana(delta: number): void {
    if (this.playerState.mana >= this.playerState.maxMana) {
      return;
    }

    const regeneration = (this.classId === 'sorcerer' ? 10 : 6) * (delta / 1000);
    this.playerState.mana = Math.min(this.playerState.maxMana, this.playerState.mana + regeneration);
  }

  private updateHud(): void {
    this.hud.update(
      {
        classId: this.classId,
        playerState: this.playerState,
        currentResumePointId: this.currentResumePointId,
        enemiesLeft: this.enemySystem.getAliveCount(),
        bossDefeated: this.bossDefeated,
        victory: this.victory,
        playerDead: this.playerDead,
      },
      this.time.now,
    );
  }

  private allocatePoint(attribute: AdventureAttributeKey): void {
    if (this.playerState.attributePoints <= 0) {
      return;
    }

    this.playerState = allocateAdventureAttributePoint(this.playerState, attribute);
    this.showMessage(`${attribute.toUpperCase()} increased.`, 1300);
    this.persistAdventureProgress('active');
  }

  private performWarriorStrike(
    damage: number,
    radius: number,
    color: number,
    isSkill = false,
  ): void {
    const facing = this.lastMoveDirection.clone().normalize();
    this.showPulse(
      this.player.x + facing.x * (radius * 0.45),
      this.player.y + facing.y * (radius * 0.45),
      radius,
      color,
    );

    const defeatEvents = this.enemySystem.damageEnemiesInStrike(
      this.player.x,
      this.player.y,
      facing.x,
      facing.y,
      radius,
      damage,
      isSkill,
    );

    for (const defeatEvent of defeatEvents) {
      this.handleEnemyDefeat(defeatEvent);
    }
  }

  private handleEnemyDefeat(defeatEvent: AdventureEnemyDefeatEvent): void {
    this.showPulse(defeatEvent.x, defeatEvent.y, defeatEvent.radius + 24, 0x8e6be0);

    const experienceResult = applyAdventureExperienceGain(this.playerState, defeatEvent.expReward);
    this.playerState = experienceResult.playerState;

    if (experienceResult.didLevelUp) {
      this.showMessage('Level up. You gained 3 attribute points.', 2600);
    }

    if (defeatEvent.isBoss) {
      this.bossDefeated = true;
      this.currentResumePointId = ADVENTURE_VICTORY_RESUME_POINT;
      statsStore.recordAdventureBossDefeat(defeatEvent.enemyId);
      this.showMessage('Crypt Warden down. The Ancient Obelisk is active.', 3200);
    }

    this.persistAdventureProgress('active');
  }

  private handleInteractionResult(
    interactionResult: AdventureInteractionResult,
  ): void {
    switch (interactionResult.kind) {
      case 'weapon-upgrade':
        this.playerState = applyAdventureWeaponUpgrade(this.playerState, interactionResult.upgrade);
        this.currentResumePointId = interactionResult.resumePointId;
        this.showMessage(interactionResult.message, interactionResult.durationMs);
        this.persistAdventureProgress('active');
        break;
      case 'shrine':
        this.currentResumePointId = interactionResult.resumePointId;
        this.playerState = restoreAdventurePlayerResources(
          this.playerState,
          interactionResult.lifeRestoreRatio,
          interactionResult.manaRestoreRatio,
        );
        this.showMessage(interactionResult.message, interactionResult.durationMs);
        this.persistAdventureProgress('active');
        break;
      case 'blocked':
        this.showMessage(interactionResult.message, interactionResult.durationMs);
        break;
      case 'victory':
        this.victory = true;
        this.pendingPersistStatus = 'cleared';
        this.currentResumePointId = interactionResult.resumePointId;
        this.showMessage(interactionResult.message, interactionResult.durationMs);
        this.persistAdventureProgress('cleared');
        break;
      case 'none':
      default:
        break;
    }
  }

  private applyDamageToPlayer(amount: number, sourceX: number, sourceY: number): void {
    if (this.playerDead || this.victory) {
      return;
    }

    this.playerState.life = Math.max(0, this.playerState.life - amount);

    const knockback = new Phaser.Math.Vector2(
      this.player.x - sourceX,
      this.player.y - sourceY,
    ).normalize();
    this.playerBody.setVelocity(
      this.playerBody.velocity.x + knockback.x * 160,
      this.playerBody.velocity.y + knockback.y * 160,
    );

    if (this.playerState.life <= 0) {
      this.playerDead = true;
      this.restoreResourcesOnPersist = true;
      statsStore.recordAdventureDeath();
      this.showMessage('You fell in the crypt. Press Enter to return to class select.', 4000);
      this.player.setFillStyle(0x6b7680, 0.85);
      this.persistAdventureProgress('active', { reviveAtCheckpoint: true });
    }
  }

  private transitionToScene(sceneKey: string): void {
    const transitionState = getAdventureTransitionState(this.victory, this.playerDead);
    this.pendingPersistStatus = transitionState.pendingPersistStatus;
    this.restoreResourcesOnPersist = transitionState.restoreResourcesOnPersist;
    this.scene.start(sceneKey);
  }

  private persistAdventureProgress(
    status: AdventureRunStatus,
    options: {
      freshStart?: boolean;
      reviveAtCheckpoint?: boolean;
    } = {},
  ): void {
    if (!this.playerState) {
      return;
    }

    const timestamp = new Date().toISOString();
    const enemySnapshots = this.enemySystem.getProgressSnapshot();
    const interactableSnapshots = this.interactableSystem.getProgressSnapshot();

    profileSaveSystem.updateAdventureProgress((progress) =>
      buildAdventureCampaignSave({
        previousProgress: progress,
        classId: this.classId,
        status,
        currentResumePointId: this.currentResumePointId,
        playerState: this.playerState,
        enemies: enemySnapshots,
        interactables: interactableSnapshots,
        bossDefeated: this.bossDefeated,
        timestamp,
        freshStart: options.freshStart,
        reviveAtCheckpoint: options.reviveAtCheckpoint,
      }),
    );

    this.pendingPersistStatus = status;
    this.restoreResourcesOnPersist = options.reviveAtCheckpoint ?? false;
  }

  private showMessage(text: string, durationMs: number): void {
    this.hud.showMessage(text, durationMs, this.time.now);
  }

  private showPulse(x: number, y: number, radius: number, color: number): void {
    const pulse = this.add.circle(x, y, radius, color, 0.28);
    pulse.setDepth(20);
    this.tweens.add({
      targets: pulse,
      alpha: 0,
      scale: 1.15,
      duration: 180,
      onComplete: () => {
        pulse.destroy();
      },
    });
  }
}
