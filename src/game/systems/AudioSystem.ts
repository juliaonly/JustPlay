import Phaser from 'phaser';

import { AUDIO_CATALOG, type AudioCueDefinition, type AudioCueId } from '../core/AudioCatalog';
import { settingsStore } from '../core/gameServices';

type BrowserWindowWithAudioContext = Window & {
  webkitAudioContext?: typeof AudioContext;
};

export class AudioSystem {
  private static fallbackContext: AudioContext | null = null;

  constructor(private readonly scene: Phaser.Scene) {
    this.syncSoundManager();
  }

  isEnabled(): boolean {
    return !settingsStore.getSnapshot().audioMuted;
  }

  toggle(): boolean {
    const muted = settingsStore.toggleAudioMuted();
    this.syncSoundManager();
    return !muted;
  }

  playCue(cueId: AudioCueId): void {
    const cue = AUDIO_CATALOG[cueId];

    if (!cue) {
      return;
    }

    if (cue.channel === 'music') {
      this.playAudio(cue.key, settingsStore.getEffectiveVolume('music') * cue.volume, cue.loop);
      return;
    }

    const volume = settingsStore.getEffectiveVolume('sfx') * cue.volume;

    if (this.scene.cache.audio.exists(cue.key)) {
      this.playAudio(cue.key, volume);
      return;
    }

    this.playFallbackTone(cue, volume);
  }

  playSfx(key: string, volume = 1): void {
    this.playAudio(key, settingsStore.getEffectiveVolume('sfx') * volume);
  }

  private playAudio(key: string, volume: number, loop = false): void {
    if (!this.isEnabled()) {
      return;
    }

    if (this.scene.cache.audio.exists(key)) {
      this.scene.sound.play(key, { loop, volume });
    }
  }

  private playFallbackTone(cue: AudioCueDefinition, volume: number): void {
    if (!this.isEnabled() || !cue.fallbackTone || cue.fallbackTone.length === 0) {
      return;
    }

    const context = this.getFallbackContext();

    if (!context) {
      return;
    }

    if (context.state === 'suspended') {
      void context.resume().catch(() => undefined);
    }

    const now = context.currentTime;
    let cursor = now;

    for (const step of cue.fallbackTone) {
      const oscillator = context.createOscillator();
      const gainNode = context.createGain();
      const durationSeconds = step.durationMs / 1000;
      const targetFrequency = step.glideToFrequency ?? step.frequency;
      const gainValue = Math.max(0.0001, Math.min(volume, 1));

      oscillator.type = step.waveform ?? 'sine';
      oscillator.frequency.setValueAtTime(step.frequency, cursor);
      oscillator.frequency.linearRampToValueAtTime(targetFrequency, cursor + durationSeconds);

      gainNode.gain.setValueAtTime(0.0001, cursor);
      gainNode.gain.exponentialRampToValueAtTime(gainValue, cursor + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, cursor + durationSeconds);

      oscillator.connect(gainNode);
      gainNode.connect(context.destination);
      oscillator.start(cursor);
      oscillator.stop(cursor + durationSeconds);

      cursor += durationSeconds + 0.015;
    }
  }

  private getFallbackContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }

    if (!AudioSystem.fallbackContext) {
      const browserWindow = window as BrowserWindowWithAudioContext;
      const AudioContextCtor = globalThis.AudioContext ?? browserWindow.webkitAudioContext;

      if (!AudioContextCtor) {
        return null;
      }

      AudioSystem.fallbackContext = new AudioContextCtor();
    }

    return AudioSystem.fallbackContext;
  }

  private syncSoundManager(): void {
    const settings = settingsStore.getSnapshot();
    this.scene.sound.mute = settings.audioMuted;
    this.scene.sound.volume = settings.masterVolume;
  }
}
