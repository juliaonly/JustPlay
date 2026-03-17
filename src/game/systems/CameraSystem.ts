import Phaser from 'phaser';

export class CameraSystem {
  constructor(private readonly scene: Phaser.Scene) {}

  configure(target: Phaser.GameObjects.GameObject, world: { width: number; height: number }): void {
    const camera = this.scene.cameras.main;

    camera.setBounds(0, 0, world.width, world.height);
    camera.setDeadzone(180, 120);
    camera.setLerp(0.14, 0.14);
    camera.startFollow(target, true);
    camera.roundPixels = true;
  }
}
