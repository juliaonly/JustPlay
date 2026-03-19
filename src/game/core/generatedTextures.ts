import Phaser from 'phaser';

function roundedCard(
  graphics: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
  fill: number,
  stroke: number,
): void {
  graphics.fillStyle(fill, 1);
  graphics.fillRoundedRect(0, 0, width, height, 14);
  graphics.lineStyle(4, stroke, 1);
  graphics.strokeRoundedRect(2, 2, width - 4, height - 4, 12);
}

export function createGeneratedTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('player-idle')) {
    return;
  }

  const graphics = scene.add.graphics();
  graphics.setVisible(false);

  graphics.clear();
  graphics.fillStyle(0x785548, 1);
  graphics.fillEllipse(18, 8, 18, 12);
  graphics.fillStyle(0xf0dcb9, 1);
  graphics.fillRoundedRect(6, 10, 24, 38, 10);
  graphics.fillStyle(0x201412, 1);
  graphics.fillRect(11, 16, 14, 8);
  graphics.generateTexture('player-idle', 36, 52);

  graphics.clear();
  graphics.fillStyle(0x785548, 1);
  graphics.fillEllipse(18, 8, 18, 12);
  graphics.fillStyle(0xf0dcb9, 1);
  graphics.fillRoundedRect(6, 10, 24, 38, 10);
  graphics.fillStyle(0x201412, 1);
  graphics.fillRect(12, 16, 14, 8);
  graphics.fillStyle(0x5f4336, 1);
  graphics.fillRect(7, 46, 8, 4);
  graphics.fillRect(21, 48, 8, 4);
  graphics.generateTexture('player-run-1', 36, 52);

  graphics.clear();
  graphics.fillStyle(0x785548, 1);
  graphics.fillEllipse(18, 8, 18, 12);
  graphics.fillStyle(0xf0dcb9, 1);
  graphics.fillRoundedRect(6, 10, 24, 38, 10);
  graphics.fillStyle(0x201412, 1);
  graphics.fillRect(10, 16, 14, 8);
  graphics.fillStyle(0x5f4336, 1);
  graphics.fillRect(9, 48, 8, 4);
  graphics.fillRect(19, 46, 8, 4);
  graphics.generateTexture('player-run-2', 36, 52);

  graphics.clear();
  graphics.fillStyle(0x785548, 1);
  graphics.fillEllipse(18, 8, 18, 12);
  graphics.fillStyle(0xf0dcb9, 1);
  graphics.fillRoundedRect(6, 10, 24, 34, 10);
  graphics.fillStyle(0x201412, 1);
  graphics.fillRect(11, 16, 14, 8);
  graphics.fillStyle(0x5f4336, 1);
  graphics.fillRect(8, 44, 8, 4);
  graphics.fillRect(20, 44, 8, 4);
  graphics.generateTexture('player-jump', 36, 52);

  graphics.clear();
  graphics.fillStyle(0x785548, 1);
  graphics.fillEllipse(18, 8, 18, 12);
  graphics.fillStyle(0xf0dcb9, 1);
  graphics.fillRoundedRect(6, 10, 24, 38, 10);
  graphics.fillStyle(0x201412, 1);
  graphics.fillRect(11, 16, 14, 8);
  graphics.fillStyle(0x5f4336, 1);
  graphics.fillRect(10, 48, 6, 4);
  graphics.fillRect(20, 48, 6, 4);
  graphics.generateTexture('player-fall', 36, 52);

  graphics.clear();
  roundedCard(graphics, 64, 64, 0x3d3644, 0x17131c);
  graphics.fillStyle(0x584f61, 1);
  graphics.fillRect(10, 16, 44, 10);
  graphics.fillRect(10, 34, 44, 10);
  graphics.generateTexture('platform', 64, 64);

  graphics.clear();
  roundedCard(graphics, 64, 140, 0x705052, 0x24191a);
  graphics.fillStyle(0xbd8b60, 1);
  graphics.fillCircle(50, 70, 6);
  graphics.generateTexture('door-closed', 64, 140);

  graphics.clear();
  roundedCard(graphics, 64, 140, 0x6d7c5f, 0x2d3524);
  graphics.fillStyle(0xd8d4ba, 0.35);
  graphics.fillRect(10, 14, 44, 112);
  graphics.generateTexture('door-open', 64, 140);

  graphics.clear();
  roundedCard(graphics, 44, 24, 0x8f6e2f, 0x382915);
  graphics.fillStyle(0xecd482, 1);
  graphics.fillCircle(12, 12, 5);
  graphics.generateTexture('switch-off', 44, 24);

  graphics.clear();
  roundedCard(graphics, 44, 24, 0x568143, 0x223619);
  graphics.fillStyle(0xdbf4a3, 1);
  graphics.fillCircle(32, 12, 5);
  graphics.generateTexture('switch-on', 44, 24);

  graphics.clear();
  graphics.fillStyle(0xe0b659, 1);
  graphics.fillCircle(18, 18, 12);
  graphics.fillRect(18, 15, 16, 6);
  graphics.strokeCircle(34, 18, 6);
  graphics.generateTexture('key', 40, 36);

  graphics.clear();
  graphics.fillStyle(0xd2b46e, 1);
  graphics.fillCircle(18, 18, 14);
  graphics.fillStyle(0xf6e7b1, 0.9);
  graphics.fillPoints(
    [
      new Phaser.Geom.Point(18, 2),
      new Phaser.Geom.Point(22, 14),
      new Phaser.Geom.Point(34, 18),
      new Phaser.Geom.Point(22, 22),
      new Phaser.Geom.Point(18, 34),
      new Phaser.Geom.Point(14, 22),
      new Phaser.Geom.Point(2, 18),
      new Phaser.Geom.Point(14, 14),
    ],
    true,
  );
  graphics.generateTexture('collectible', 36, 36);

  graphics.clear();
  roundedCard(graphics, 40, 80, 0x5b4c7a, 0x221d31);
  graphics.fillStyle(0xc9b8ff, 0.5);
  graphics.fillRect(8, 14, 24, 52);
  graphics.generateTexture('checkpoint-off', 40, 80);

  graphics.clear();
  roundedCard(graphics, 40, 80, 0x8d6dd6, 0x30214d);
  graphics.fillStyle(0xf8ecff, 0.7);
  graphics.fillRect(8, 14, 24, 52);
  graphics.generateTexture('checkpoint-on', 40, 80);

  graphics.clear();
  roundedCard(graphics, 60, 60, 0x8d6a43, 0x3a2514);
  graphics.fillStyle(0xc79d6f, 1);
  graphics.fillRect(10, 10, 40, 40);
  graphics.generateTexture('box', 60, 60);

  graphics.clear();
  roundedCard(graphics, 70, 110, 0x274b42, 0x132420);
  graphics.fillStyle(0x8ef0d6, 1);
  graphics.fillRect(18, 14, 34, 82);
  graphics.generateTexture('exit', 70, 110);

  graphics.clear();
  graphics.fillStyle(0x8f242a, 1);
  graphics.fillTriangle(0, 28, 14, 0, 28, 28);
  graphics.fillTriangle(24, 28, 38, 0, 52, 28);
  graphics.fillTriangle(48, 28, 62, 0, 76, 28);
  graphics.generateTexture('hazard', 76, 28);

  graphics.clear();
  roundedCard(graphics, 84, 84, 0x281f31, 0x0d0a12);
  graphics.generateTexture('panel', 84, 84);

  graphics.destroy();

  if (!scene.anims.exists('player-idle')) {
    scene.anims.create({
      key: 'player-idle',
      frames: [{ key: 'player-idle' }],
      frameRate: 1,
      repeat: -1,
    });
  }

  if (!scene.anims.exists('player-run')) {
    scene.anims.create({
      key: 'player-run',
      frames: [
        { key: 'player-run-1' },
        { key: 'player-idle' },
        { key: 'player-run-2' },
        { key: 'player-idle' },
      ],
      frameRate: 10,
      repeat: -1,
    });
  }

  if (!scene.anims.exists('player-jump')) {
    scene.anims.create({
      key: 'player-jump',
      frames: [{ key: 'player-jump' }],
      frameRate: 1,
      repeat: -1,
    });
  }

  if (!scene.anims.exists('player-fall')) {
    scene.anims.create({
      key: 'player-fall',
      frames: [{ key: 'player-fall' }],
      frameRate: 1,
      repeat: -1,
    });
  }
}
