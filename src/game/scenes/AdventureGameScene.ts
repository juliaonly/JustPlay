import Phaser from 'phaser';

import {
  ADVENTURE_CLASSES,
  ADVENTURE_ENEMIES,
  ADVENTURE_INTERACTABLES,
  ADVENTURE_WALLS,
  ADVENTURE_WORLD,
} from '../adventure/adventureData';
import type {
  AdventureAttributeKey,
  AdventureAttributes,
  AdventureClassId,
  AdventureInteractableDefinition,
} from '../adventure/types';
import { SCENE_KEYS } from '../core/sceneKeys';

interface AdventureGameInitData {
  classId?: AdventureClassId;
}

interface AdventureEnemyRuntime {
  id: string;
  kind: 'ghoul' | 'cultist' | 'warden';
  circle: Phaser.GameObjects.Arc;
  body: Phaser.Physics.Arcade.Body;
  barBg: Phaser.GameObjects.Rectangle;
  barFill: Phaser.GameObjects.Rectangle;
  radius: number;
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  expReward: number;
  chaseRange: number;
  attackRange: number;
  lastAttackAt: number;
  dead: boolean;
}

interface AdventureProjectile {
  circle: Phaser.GameObjects.Arc;
  body: Phaser.Physics.Arcade.Body;
  radius: number;
  damage: number;
  expiresAt: number;
}

interface AdventureInteractableRuntime {
  definition: AdventureInteractableDefinition;
  rectangle: Phaser.GameObjects.Rectangle;
  used: boolean;
}

interface MovementStateKey {
  readonly isDown: boolean;
}

interface AdventurePlayerState {
  classId: AdventureClassId;
  level: number;
  experience: number;
  experienceToNext: number;
  attributePoints: number;
  attributes: AdventureAttributes;
  life: number;
  maxLife: number;
  mana: number;
  maxMana: number;
  weaponName: string;
  attackBonus: number;
  skillBonus: number;
  lifeBonus: number;
  manaBonus: number;
}

export class AdventureGameScene extends Phaser.Scene {
  private classId: AdventureClassId = 'warrior';
  private playerState!: AdventurePlayerState;
  private player!: Phaser.GameObjects.Arc;
  private playerBody!: Phaser.Physics.Arcade.Body;
  private movementKeys!: {
    up: MovementStateKey;
    down: MovementStateKey;
    left: MovementStateKey;
    right: MovementStateKey;
  };
  private attackKey!: Phaser.Input.Keyboard.Key;
  private skillKey!: Phaser.Input.Keyboard.Key;
  private interactKey!: Phaser.Input.Keyboard.Key;
  private confirmKey!: Phaser.Input.Keyboard.Key;
  private hubKey!: Phaser.Input.Keyboard.Key;
  private attributeKeys!: Record<AdventureAttributeKey, Phaser.Input.Keyboard.Key>;
  private lastMoveDirection = new Phaser.Math.Vector2(1, 0);
  private lastAttackAt = 0;
  private lastSkillAt = 0;
  private enemies: AdventureEnemyRuntime[] = [];
  private projectiles: AdventureProjectile[] = [];
  private interactables: AdventureInteractableRuntime[] = [];
  private walls: Phaser.GameObjects.Rectangle[] = [];
  private messageText!: Phaser.GameObjects.Text;
  private promptText!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;
  private summaryText!: Phaser.GameObjects.Text;
  private lifeBar!: Phaser.GameObjects.Rectangle;
  private manaBar!: Phaser.GameObjects.Rectangle;
  private experienceBar!: Phaser.GameObjects.Rectangle;
  private messageUntil = 0;
  private playerDead = false;
  private victory = false;
  private bossDefeated = false;

  constructor() {
    super(SCENE_KEYS.ADVENTURE_GAME);
  }

  init(data: AdventureGameInitData = {}): void {
    this.classId = data.classId ?? 'warrior';
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0a0f14');
    this.physics.world.setBounds(0, 0, ADVENTURE_WORLD.width, ADVENTURE_WORLD.height);

    this.createBackdrop();
    this.createWalls();
    this.createPlayer();
    this.createEnemies();
    this.createInteractables();
    this.createHud();
    this.configureCamera();
    this.configureInput();

    this.showMessage('Quest: defeat the Crypt Warden and awaken the Ancient Obelisk.', 4200);
  }

  update(time: number, delta: number): void {
    if (Phaser.Input.Keyboard.JustDown(this.hubKey)) {
      this.scene.start(SCENE_KEYS.MAIN_MENU);
      return;
    }

    if (this.playerDead || this.victory) {
      this.playerBody.setVelocity(0, 0);

      if (Phaser.Input.Keyboard.JustDown(this.confirmKey)) {
        this.scene.start(
          this.victory ? SCENE_KEYS.MAIN_MENU : SCENE_KEYS.ADVENTURE_MENU,
        );
      }

      this.updateHud();
      return;
    }

    this.handleMovement();
    this.handleAttributeSpend();
    this.handleAttack(time);
    this.handleSkill(time);
    this.handleInteraction();
    this.updateEnemies(time);
    this.updateProjectiles(time);
    this.regenerateMana(delta);
    this.updateHud();

    if (time > this.messageUntil && this.messageText.text !== '') {
      this.messageText.setText('');
    }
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
    this.playerState = {
      classId: this.classId,
      level: 1,
      experience: 0,
      experienceToNext: 60,
      attributePoints: 0,
      attributes: { ...classTemplate.baseAttributes },
      life: 0,
      maxLife: 0,
      mana: 0,
      maxMana: 0,
      weaponName: classTemplate.id === 'warrior' ? 'Rust Sword' : 'Apprentice Focus',
      attackBonus: 0,
      skillBonus: 0,
      lifeBonus: 0,
      manaBonus: 0,
    };

    this.recalculatePlayerState(false);

    this.player = this.add.circle(210, 1400, 22, classTemplate.tint, 1);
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
    for (const spawn of ADVENTURE_ENEMIES) {
      const stats = this.getEnemyStats(spawn.kind);
      const circle = this.add.circle(spawn.x, spawn.y, stats.radius, stats.color, 1);
      circle.setStrokeStyle(3, 0x11161c, 0.5);
      circle.setDepth(8);

      this.physics.add.existing(circle);
      const body = circle.body as Phaser.Physics.Arcade.Body;
      body.setCircle(stats.radius);
      body.setAllowGravity(false);
      body.setCollideWorldBounds(true);
      body.setMaxVelocity(stats.speed, stats.speed);
      body.setDrag(900, 900);

      for (const wall of this.walls) {
        this.physics.add.collider(circle, wall);
      }

      this.physics.add.collider(this.player, circle);

      const barBg = this.add.rectangle(spawn.x, spawn.y - stats.radius - 12, 46, 6, 0x14181c, 0.92);
      barBg.setDepth(12);

      const barFill = this.add.rectangle(spawn.x - 23, spawn.y - stats.radius - 12, 46, 6, 0xc24a54, 1);
      barFill.setOrigin(0, 0.5);
      barFill.setDepth(13);

      this.enemies.push({
        id: spawn.id,
        kind: spawn.kind,
        circle,
        body,
        barBg,
        barFill,
        radius: stats.radius,
        health: stats.maxHealth,
        maxHealth: stats.maxHealth,
        speed: stats.speed,
        damage: stats.damage,
        expReward: stats.expReward,
        chaseRange: stats.chaseRange,
        attackRange: stats.attackRange,
        lastAttackAt: 0,
        dead: false,
      });
    }
  }

  private createInteractables(): void {
    for (const definition of ADVENTURE_INTERACTABLES) {
      const tint =
        definition.kind === 'weapon-rack'
          ? 0xb88a52
          : definition.kind === 'shrine'
            ? 0x67a3c7
            : 0x8e6be0;

      const rectangle = this.add
        .rectangle(definition.x, definition.y, definition.width, definition.height, tint, 0.95)
        .setStrokeStyle(3, 0xf4ecde, 0.18)
        .setDepth(6);

      this.physics.add.existing(rectangle, true);
      this.interactables.push({
        definition,
        rectangle,
        used: false,
      });
    }
  }

  private configureCamera(): void {
    this.cameras.main.setBounds(0, 0, ADVENTURE_WORLD.width, ADVENTURE_WORLD.height);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setDeadzone(140, 90);
  }

  private configureInput(): void {
    const keyboard = this.input.keyboard;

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

  private createHud(): void {
    const panel = this.add.rectangle(180, 118, 320, 180, 0x131b23, 0.92);
    panel.setScrollFactor(0);
    panel.setStrokeStyle(2, 0xf4ecde, 0.1);

    this.add
      .text(40, 36, 'Adventure', {
        color: '#f4ecde',
        fontFamily: 'Georgia, Trebuchet MS, serif',
        fontSize: '30px',
      })
      .setScrollFactor(0);

    this.add
      .text(40, 68, `${ADVENTURE_CLASSES[this.classId].label}  |  Weapon`, {
        color: '#c8c0b3',
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
      })
      .setScrollFactor(0);

    this.add.rectangle(40, 100, 220, 14, 0x27131a, 0.92).setOrigin(0, 0.5).setScrollFactor(0);
    this.lifeBar = this.add.rectangle(40, 100, 220, 14, 0xc24a54, 1).setOrigin(0, 0.5).setScrollFactor(0);

    this.add.rectangle(40, 126, 220, 14, 0x162238, 0.92).setOrigin(0, 0.5).setScrollFactor(0);
    this.manaBar = this.add.rectangle(40, 126, 220, 14, 0x5b8ce0, 1).setOrigin(0, 0.5).setScrollFactor(0);

    this.add.rectangle(40, 152, 220, 10, 0x182018, 0.92).setOrigin(0, 0.5).setScrollFactor(0);
    this.experienceBar = this.add.rectangle(40, 152, 220, 10, 0x79be61, 1).setOrigin(0, 0.5).setScrollFactor(0);

    this.summaryText = this.add.text(300, 34, '', {
      align: 'left',
      color: '#d7cab7',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      wordWrap: { width: 250 },
    });
    this.summaryText.setScrollFactor(0);

    this.objectiveText = this.add.text(915, 28, '', {
      align: 'left',
      color: '#d7cab7',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '17px',
      wordWrap: { width: 320 },
    });
    this.objectiveText.setScrollFactor(0);

    this.messageText = this.add.text(40, 676, '', {
      color: '#f4ecde',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
    });
    this.messageText.setScrollFactor(0);

    this.promptText = this.add.text(1240, 676, '', {
      color: '#f4ecde',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
    });
    this.promptText.setOrigin(1, 0);
    this.promptText.setScrollFactor(0);
  }

  private handleMovement(): void {
    const direction = new Phaser.Math.Vector2(
      (this.movementKeys.left.isDown ? -1 : 0) + (this.movementKeys.right.isDown ? 1 : 0),
      (this.movementKeys.up.isDown ? -1 : 0) + (this.movementKeys.down.isDown ? 1 : 0),
    );

    if (direction.lengthSq() > 0) {
      direction.normalize();
      this.lastMoveDirection.copy(direction);
    }

    const speed = ADVENTURE_CLASSES[this.classId].moveSpeed + this.playerState.attributes.dexterity * 2;
    this.playerBody.setVelocity(direction.x * speed, direction.y * speed);
  }

  private handleAttributeSpend(): void {
    if (this.playerState.attributePoints <= 0) {
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.attributeKeys.strength)) {
      this.allocatePoint('strength');
    } else if (Phaser.Input.Keyboard.JustDown(this.attributeKeys.dexterity)) {
      this.allocatePoint('dexterity');
    } else if (Phaser.Input.Keyboard.JustDown(this.attributeKeys.intelligence)) {
      this.allocatePoint('intelligence');
    } else if (Phaser.Input.Keyboard.JustDown(this.attributeKeys.vitality)) {
      this.allocatePoint('vitality');
    }
  }

  private handleAttack(time: number): void {
    const classTemplate = ADVENTURE_CLASSES[this.classId];

    if (!Phaser.Input.Keyboard.JustDown(this.attackKey)) {
      return;
    }

    if (time - this.lastAttackAt < classTemplate.attackCooldown) {
      return;
    }

    this.lastAttackAt = time;

    if (this.classId === 'warrior') {
      this.performWarriorStrike(this.getAttackDamage(), classTemplate.attackRange, 0xffbe86);
      return;
    }

    this.spawnProjectile(this.lastMoveDirection.clone(), this.getAttackDamage(), 640, 1050, 0x9cb9ff, 10);
    this.showPulse(this.player.x + this.lastMoveDirection.x * 26, this.player.y + this.lastMoveDirection.y * 26, 20, 0x8ba6ff);
  }

  private handleSkill(time: number): void {
    const classTemplate = ADVENTURE_CLASSES[this.classId];

    if (!Phaser.Input.Keyboard.JustDown(this.skillKey)) {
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

    if (this.classId === 'warrior') {
      this.performWarriorStrike(this.getSkillDamage(), 126, 0xe7a466, true);
      return;
    }

    const baseAngle = Math.atan2(this.lastMoveDirection.y, this.lastMoveDirection.x);
    [-0.25, 0, 0.25].forEach((offset) => {
      const direction = new Phaser.Math.Vector2(
        Math.cos(baseAngle + offset),
        Math.sin(baseAngle + offset),
      );
      this.spawnProjectile(direction, this.getSkillDamage(), 720, 1300, 0xdab2ff, 14);
    });
    this.showPulse(this.player.x, this.player.y, 42, 0x9a7bf7);
  }

  private handleInteraction(): void {
    const interactable = this.getClosestInteractable();

    if (!interactable) {
      this.promptText.setText('');
      return;
    }

    if (
      (interactable.definition.kind === 'weapon-rack' || interactable.definition.kind === 'shrine')
      && interactable.used
    ) {
      this.promptText.setText('');
      return;
    }

    this.promptText.setText(`E - ${interactable.definition.label}`);

    if (!Phaser.Input.Keyboard.JustDown(this.interactKey)) {
      return;
    }

    switch (interactable.definition.kind) {
      case 'weapon-rack':
        this.applyWeaponUpgrade(interactable);
        break;
      case 'shrine':
        this.useShrine(interactable);
        break;
      case 'obelisk':
        this.activateObelisk();
        break;
      default:
        break;
    }
  }

  private updateEnemies(time: number): void {
    for (const enemy of this.enemies) {
      if (enemy.dead) {
        continue;
      }

      const distance = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        enemy.circle.x,
        enemy.circle.y,
      );

      if (distance <= enemy.attackRange) {
        enemy.body.setVelocity(0, 0);

        if (time - enemy.lastAttackAt > 900) {
          enemy.lastAttackAt = time;
          this.applyDamageToPlayer(enemy.damage, enemy.circle.x, enemy.circle.y);
          this.showPulse(enemy.circle.x, enemy.circle.y, enemy.radius + 14, 0xc24a54);
        }
      } else if (distance <= enemy.chaseRange) {
        const direction = new Phaser.Math.Vector2(
          this.player.x - enemy.circle.x,
          this.player.y - enemy.circle.y,
        ).normalize();

        enemy.body.setVelocity(direction.x * enemy.speed, direction.y * enemy.speed);
      } else {
        enemy.body.setVelocity(0, 0);
      }

      enemy.barBg.setPosition(enemy.circle.x, enemy.circle.y - enemy.radius - 12);
      enemy.barFill.setPosition(enemy.circle.x - 23, enemy.circle.y - enemy.radius - 12);
    }
  }

  private updateProjectiles(time: number): void {
    const nextProjectiles: AdventureProjectile[] = [];

    for (const projectile of this.projectiles) {
      if (time >= projectile.expiresAt || !projectile.circle.active) {
        this.destroyProjectile(projectile);
        continue;
      }

      let hitEnemy = false;

      for (const enemy of this.enemies) {
        if (enemy.dead) {
          continue;
        }

        const distance = Phaser.Math.Distance.Between(
          projectile.circle.x,
          projectile.circle.y,
          enemy.circle.x,
          enemy.circle.y,
        );

        if (distance <= projectile.radius + enemy.radius) {
          this.damageEnemy(enemy, projectile.damage);
          this.showPulse(projectile.circle.x, projectile.circle.y, projectile.radius + 10, 0x94b5ff);
          this.destroyProjectile(projectile);
          hitEnemy = true;
          break;
        }
      }

      if (!hitEnemy) {
        nextProjectiles.push(projectile);
      }
    }

    this.projectiles = nextProjectiles;
  }

  private regenerateMana(delta: number): void {
    if (this.playerState.mana >= this.playerState.maxMana) {
      return;
    }

    const regeneration = (this.classId === 'sorcerer' ? 10 : 6) * (delta / 1000);
    this.playerState.mana = Math.min(this.playerState.maxMana, this.playerState.mana + regeneration);
  }

  private updateHud(): void {
    const lifeRatio = this.playerState.maxLife <= 0 ? 0 : this.playerState.life / this.playerState.maxLife;
    const manaRatio = this.playerState.maxMana <= 0 ? 0 : this.playerState.mana / this.playerState.maxMana;
    const experienceRatio =
      this.playerState.experienceToNext <= 0
        ? 0
        : this.playerState.experience / this.playerState.experienceToNext;

    this.lifeBar.width = 220 * lifeRatio;
    this.manaBar.width = 220 * manaRatio;
    this.experienceBar.width = 220 * experienceRatio;

    this.summaryText.setText(
      [
        `Lvl ${this.playerState.level}  |  ${ADVENTURE_CLASSES[this.classId].label}`,
        `Life ${Math.ceil(this.playerState.life)}/${this.playerState.maxLife}  Mana ${Math.ceil(this.playerState.mana)}/${this.playerState.maxMana}`,
        `Weapon: ${this.playerState.weaponName}`,
        `Points: ${this.playerState.attributePoints}  |  EXP ${Math.floor(this.playerState.experience)}/${this.playerState.experienceToNext}`,
        `STR ${this.playerState.attributes.strength}  DEX ${this.playerState.attributes.dexterity}  INT ${this.playerState.attributes.intelligence}  VIT ${this.playerState.attributes.vitality}`,
      ].join('\n'),
    );

    const enemiesLeft = this.enemies.filter((enemy) => !enemy.dead).length;
    const objectiveLabel = this.bossDefeated
      ? 'Quest: return to the Ancient Obelisk and interact to finish.'
      : 'Quest: push east and defeat the Crypt Warden.';

    this.objectiveText.setText(
      [
        objectiveLabel,
        `Enemies left: ${enemiesLeft}`,
        this.bossDefeated ? 'The obelisk is awake.' : 'The obelisk is still sealed.',
        this.playerDead
          ? 'Press Enter to return to class select.'
          : this.victory
            ? 'Press Enter to return to JustPlay.'
            : 'Spend points with 1/2/3/4.',
      ].join('\n'),
    );

    for (const enemy of this.enemies) {
      if (enemy.dead) {
        enemy.barBg.setVisible(false);
        enemy.barFill.setVisible(false);
        continue;
      }

      enemy.barBg.setVisible(true);
      enemy.barFill.setVisible(true);
      enemy.barFill.width = 46 * (enemy.health / enemy.maxHealth);
    }
  }

  private allocatePoint(attribute: AdventureAttributeKey): void {
    if (this.playerState.attributePoints <= 0) {
      return;
    }

    this.playerState.attributes[attribute] += 1;
    this.playerState.attributePoints -= 1;
    this.recalculatePlayerState(true);
    this.showMessage(`${attribute.toUpperCase()} increased.`, 1300);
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

    for (const enemy of this.enemies) {
      if (enemy.dead) {
        continue;
      }

      const toEnemy = new Phaser.Math.Vector2(
        enemy.circle.x - this.player.x,
        enemy.circle.y - this.player.y,
      );
      const distance = toEnemy.length();

      if (distance > radius) {
        continue;
      }

      const normalized = toEnemy.clone().normalize();
      const directionalGate = isSkill ? -1 : 0.15;

      if (normalized.dot(facing) >= directionalGate) {
        this.damageEnemy(enemy, damage);
      }
    }
  }

  private spawnProjectile(
    direction: Phaser.Math.Vector2,
    damage: number,
    speed: number,
    lifetimeMs: number,
    color: number,
    radius: number,
  ): void {
    const projectileCircle = this.add.circle(
      this.player.x + direction.x * 34,
      this.player.y + direction.y * 34,
      radius,
      color,
      1,
    );
    projectileCircle.setDepth(14);

    this.physics.add.existing(projectileCircle);
    const body = projectileCircle.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setCircle(radius);
    body.setVelocity(direction.x * speed, direction.y * speed);

    this.projectiles.push({
      circle: projectileCircle,
      body,
      radius,
      damage,
      expiresAt: this.time.now + lifetimeMs,
    });
  }

  private damageEnemy(enemy: AdventureEnemyRuntime, damage: number): void {
    if (enemy.dead) {
      return;
    }

    enemy.health = Math.max(0, enemy.health - damage);
    enemy.circle.setScale(1.08);
    this.tweens.add({
      targets: enemy.circle,
      scale: 1,
      duration: 90,
    });

    if (enemy.health <= 0) {
      enemy.dead = true;
      enemy.body.setVelocity(0, 0);
      enemy.body.enable = false;
      enemy.circle.setFillStyle(0x2b3138, 0.65);
      this.showPulse(enemy.circle.x, enemy.circle.y, enemy.radius + 24, 0x8e6be0);
      this.gainExperience(enemy.expReward);

      if (enemy.kind === 'warden') {
        this.bossDefeated = true;
        this.showMessage('Crypt Warden down. The Ancient Obelisk is active.', 3200);
      }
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
      this.showMessage('You fell in the crypt. Press Enter to choose a class again.', 4000);
      this.player.setFillStyle(0x6b7680, 0.85);
    }
  }

  private gainExperience(amount: number): void {
    this.playerState.experience += amount;

    while (this.playerState.experience >= this.playerState.experienceToNext) {
      this.playerState.experience -= this.playerState.experienceToNext;
      this.playerState.level += 1;
      this.playerState.attributePoints += 3;
      this.playerState.experienceToNext = Math.round(this.playerState.experienceToNext * 1.35);
      this.recalculatePlayerState(true);
      this.playerState.life = Math.min(
        this.playerState.maxLife,
        this.playerState.life + this.playerState.maxLife * 0.3,
      );
      this.playerState.mana = Math.min(
        this.playerState.maxMana,
        this.playerState.mana + this.playerState.maxMana * 0.35,
      );
      this.showMessage('Level up. You gained 3 attribute points.', 2600);
    }
  }

  private applyWeaponUpgrade(interactable: AdventureInteractableRuntime): void {
    if (interactable.used || !interactable.definition.weaponByClass) {
      return;
    }

    const upgrade = interactable.definition.weaponByClass[this.classId];
    this.playerState.weaponName = upgrade.name;
    this.playerState.attackBonus += upgrade.attackBonus;
    this.playerState.skillBonus += upgrade.skillBonus;
    this.playerState.lifeBonus += upgrade.lifeBonus;
    this.playerState.manaBonus += upgrade.manaBonus;
    interactable.used = true;
    interactable.rectangle.setFillStyle(0x424b56, 0.55);
    this.recalculatePlayerState(true);
    this.showMessage(`Equipped ${upgrade.name}.`, 2200);
  }

  private useShrine(interactable: AdventureInteractableRuntime): void {
    if (interactable.used) {
      return;
    }

    interactable.used = true;
    interactable.rectangle.setFillStyle(0x3f4f63, 0.55);
    this.playerState.life = Math.min(
      this.playerState.maxLife,
      this.playerState.life + this.playerState.maxLife * 0.45,
    );
    this.playerState.mana = Math.min(
      this.playerState.maxMana,
      this.playerState.mana + this.playerState.maxMana * 0.55,
    );
    this.showMessage('Moon Shrine restores your reserves.', 1800);
  }

  private activateObelisk(): void {
    if (!this.bossDefeated) {
      this.showMessage('The obelisk rejects you. Something stronger still lives.', 2000);
      return;
    }

    if (this.victory) {
      return;
    }

    this.victory = true;
    this.showMessage('Adventure prototype clear. Press Enter to return to JustPlay.', 5000);
  }

  private getClosestInteractable(): AdventureInteractableRuntime | null {
    let closest: AdventureInteractableRuntime | null = null;
    let closestDistance = 86;

    for (const interactable of this.interactables) {
      const distance = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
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

  private getAttackDamage(): number {
    if (this.classId === 'warrior') {
      return (
        ADVENTURE_CLASSES[this.classId].baseAttack
        + this.playerState.attackBonus
        + this.playerState.attributes.strength * 2
        + this.playerState.attributes.dexterity
        + this.playerState.level * 2
      );
    }

    return (
      ADVENTURE_CLASSES[this.classId].baseAttack
      + this.playerState.attackBonus
      + this.playerState.attributes.intelligence * 1.7
      + this.playerState.attributes.dexterity * 0.7
      + this.playerState.level * 1.5
    );
  }

  private getSkillDamage(): number {
    if (this.classId === 'warrior') {
      return (
        ADVENTURE_CLASSES[this.classId].baseSkill
        + this.playerState.skillBonus
        + this.playerState.attributes.strength * 2.4
        + this.playerState.attributes.vitality
        + this.playerState.level * 2.2
      );
    }

    return (
      ADVENTURE_CLASSES[this.classId].baseSkill
      + this.playerState.skillBonus
      + this.playerState.attributes.intelligence * 2.8
      + this.playerState.attributes.dexterity
      + this.playerState.level * 2
    );
  }

  private recalculatePlayerState(preserveRatios: boolean): void {
    const lifeRatio =
      preserveRatios && this.playerState.maxLife > 0
        ? this.playerState.life / this.playerState.maxLife
        : 1;
    const manaRatio =
      preserveRatios && this.playerState.maxMana > 0
        ? this.playerState.mana / this.playerState.maxMana
        : 1;

    const template = ADVENTURE_CLASSES[this.classId];
    this.playerState.maxLife = Math.round(
      template.baseLife
      + this.playerState.attributes.vitality * 14
      + this.playerState.attributes.strength * 3
      + this.playerState.level * 8
      + this.playerState.lifeBonus,
    );
    this.playerState.maxMana = Math.round(
      template.baseMana
      + this.playerState.attributes.intelligence * 13
      + this.playerState.attributes.dexterity * 2
      + this.playerState.level * 5
      + this.playerState.manaBonus,
    );

    this.playerState.life = Math.max(
      1,
      Math.min(this.playerState.maxLife, this.playerState.maxLife * lifeRatio),
    );
    this.playerState.mana = Math.max(
      0,
      Math.min(this.playerState.maxMana, this.playerState.maxMana * manaRatio),
    );
  }

  private showMessage(text: string, durationMs: number): void {
    this.messageText.setText(text);
    this.messageUntil = this.time.now + durationMs;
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

  private destroyProjectile(projectile: AdventureProjectile): void {
    projectile.body.destroy();
    projectile.circle.destroy();
  }

  private getEnemyStats(kind: AdventureEnemyRuntime['kind']): {
    radius: number;
    maxHealth: number;
    speed: number;
    damage: number;
    expReward: number;
    chaseRange: number;
    attackRange: number;
    color: number;
  } {
    switch (kind) {
      case 'ghoul':
        return {
          radius: 18,
          maxHealth: 48,
          speed: 130,
          damage: 10,
          expReward: 18,
          chaseRange: 250,
          attackRange: 42,
          color: 0x78a36f,
        };
      case 'cultist':
        return {
          radius: 18,
          maxHealth: 60,
          speed: 150,
          damage: 13,
          expReward: 24,
          chaseRange: 280,
          attackRange: 44,
          color: 0x9a6b84,
        };
      case 'warden':
        return {
          radius: 28,
          maxHealth: 240,
          speed: 120,
          damage: 22,
          expReward: 110,
          chaseRange: 360,
          attackRange: 56,
          color: 0x9174d0,
        };
      default:
        return {
          radius: 18,
          maxHealth: 48,
          speed: 130,
          damage: 10,
          expReward: 18,
          chaseRange: 250,
          attackRange: 42,
          color: 0x78a36f,
        };
    }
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
