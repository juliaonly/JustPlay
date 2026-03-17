import Phaser from 'phaser';

const AUDIO_STORAGE_KEY = 'justplay-audio-enabled-v1';

export class AudioSystem {
  private enabled = true;

  constructor(private readonly scene: Phaser.Scene) {
    if (typeof window !== 'undefined') {
      this.enabled = window.localStorage.getItem(AUDIO_STORAGE_KEY) !== 'false';
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  toggle(): boolean {
    this.enabled = !this.enabled;

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(AUDIO_STORAGE_KEY, String(this.enabled));
    }

    return this.enabled;
  }

  playSfx(key: string): void {
    if (!this.enabled) {
      return;
    }

    if (this.scene.cache.audio.exists(key)) {
      this.scene.sound.play(key, { volume: 0.35 });
    }
  }
}
