export interface AudioCueToneStep {
  frequency: number;
  durationMs: number;
  waveform?: OscillatorType;
  glideToFrequency?: number;
}

export interface AudioCueDefinition {
  key: string;
  channel: 'music' | 'sfx';
  volume: number;
  loop?: boolean;
  assetPath?: string;
  fallbackTone?: AudioCueToneStep[];
}

export const AUDIO_CATALOG = {
  'ui.confirm': {
    key: 'ui-confirm',
    channel: 'sfx',
    volume: 0.6,
    assetPath: 'assets/audio/ui/ui-confirm.wav',
    fallbackTone: [
      { frequency: 620, durationMs: 70, waveform: 'triangle' },
      { frequency: 860, durationMs: 90, waveform: 'triangle' },
    ],
  },
  'ui.back': {
    key: 'ui-back',
    channel: 'sfx',
    volume: 0.45,
    assetPath: 'assets/audio/ui/ui-back.wav',
    fallbackTone: [
      { frequency: 420, durationMs: 80, waveform: 'triangle' },
      { frequency: 300, durationMs: 90, waveform: 'triangle' },
    ],
  },
  'keys.levelStart': {
    key: 'keys-level-start',
    channel: 'sfx',
    volume: 0.48,
    assetPath: 'assets/audio/keys/keys-level-start.wav',
    fallbackTone: [
      { frequency: 392, durationMs: 80, waveform: 'sine' },
      { frequency: 523, durationMs: 110, waveform: 'sine' },
    ],
  },
  'keys.keyPickup': {
    key: 'keys-key-pickup',
    channel: 'sfx',
    volume: 0.64,
    assetPath: 'assets/audio/keys/keys-key-pickup.wav',
    fallbackTone: [
      { frequency: 740, durationMs: 70, waveform: 'triangle' },
      { frequency: 988, durationMs: 110, waveform: 'triangle' },
    ],
  },
  'keys.switch': {
    key: 'keys-switch',
    channel: 'sfx',
    volume: 0.5,
    assetPath: 'assets/audio/keys/keys-switch.wav',
    fallbackTone: [
      { frequency: 360, durationMs: 70, waveform: 'square' },
      { frequency: 450, durationMs: 90, waveform: 'square' },
    ],
  },
  'keys.collectible': {
    key: 'keys-collectible',
    channel: 'sfx',
    volume: 0.58,
    assetPath: 'assets/audio/keys/keys-collectible.wav',
    fallbackTone: [
      { frequency: 660, durationMs: 80, waveform: 'triangle' },
      { frequency: 880, durationMs: 100, waveform: 'triangle' },
      { frequency: 1180, durationMs: 120, waveform: 'triangle' },
    ],
  },
  'keys.secret': {
    key: 'keys-secret',
    channel: 'sfx',
    volume: 0.52,
    assetPath: 'assets/audio/keys/keys-secret.wav',
    fallbackTone: [
      { frequency: 320, durationMs: 120, waveform: 'sine' },
      { frequency: 480, durationMs: 130, waveform: 'triangle' },
      { frequency: 640, durationMs: 140, waveform: 'triangle' },
    ],
  },
  'keys.doorOpen': {
    key: 'keys-door-open',
    channel: 'sfx',
    volume: 0.56,
    assetPath: 'assets/audio/keys/keys-door-open.wav',
    fallbackTone: [
      { frequency: 290, durationMs: 120, waveform: 'sawtooth', glideToFrequency: 430 },
    ],
  },
  'keys.checkpoint': {
    key: 'keys-checkpoint',
    channel: 'sfx',
    volume: 0.55,
    assetPath: 'assets/audio/keys/keys-checkpoint.wav',
    fallbackTone: [
      { frequency: 520, durationMs: 90, waveform: 'sine' },
      { frequency: 780, durationMs: 150, waveform: 'triangle' },
    ],
  },
  'keys.hit': {
    key: 'keys-hit',
    channel: 'sfx',
    volume: 0.58,
    assetPath: 'assets/audio/keys/keys-hit.wav',
    fallbackTone: [
      { frequency: 180, durationMs: 60, waveform: 'sawtooth' },
      { frequency: 120, durationMs: 120, waveform: 'sawtooth' },
    ],
  },
  'keys.runFailed': {
    key: 'keys-run-failed',
    channel: 'sfx',
    volume: 0.58,
    assetPath: 'assets/audio/keys/keys-run-failed.wav',
    fallbackTone: [
      { frequency: 280, durationMs: 100, waveform: 'triangle' },
      { frequency: 220, durationMs: 120, waveform: 'triangle' },
      { frequency: 160, durationMs: 160, waveform: 'triangle' },
    ],
  },
  'keys.levelComplete': {
    key: 'keys-level-complete',
    channel: 'sfx',
    volume: 0.72,
    assetPath: 'assets/audio/keys/keys-level-complete.wav',
    fallbackTone: [
      { frequency: 523, durationMs: 90, waveform: 'triangle' },
      { frequency: 659, durationMs: 90, waveform: 'triangle' },
      { frequency: 784, durationMs: 160, waveform: 'triangle' },
    ],
  },
  'adventure.title': {
    key: 'adventure-title',
    channel: 'music',
    volume: 0.55,
    loop: true,
    assetPath: 'assets/audio/adventure/adventure-title.wav',
  },
} as const satisfies Record<string, AudioCueDefinition>;

export type AudioCueId = keyof typeof AUDIO_CATALOG;
