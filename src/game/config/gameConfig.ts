import Phaser from 'phaser';

import { AdventureGameScene } from '../scenes/AdventureGameScene';
import { AdventureMenuScene } from '../scenes/AdventureMenuScene';
import { BootScene } from '../scenes/BootScene';
import { GameScene } from '../scenes/GameScene';
import { KeysChapterResultsScene } from '../scenes/KeysChapterResultsScene';
import { KeysMenuScene } from '../scenes/KeysMenuScene';
import { LevelSelectScene } from '../scenes/LevelSelectScene';
import { MainMenuScene } from '../scenes/MainMenuScene';
import { PauseScene } from '../scenes/PauseScene';
import { PlatformArchiveScene } from '../scenes/PlatformArchiveScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { UIScene } from '../scenes/UIScene';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export function createGameConfig(parent: string): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#0d0b12',
    render: {
      antialias: true,
      pixelArt: false,
    },
    input: {
      keyboard: true,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: {
          x: 0,
          y: 1800,
        },
        debug: false,
      },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    scene: [
      BootScene,
      PreloadScene,
      MainMenuScene,
      PlatformArchiveScene,
      KeysMenuScene,
      KeysChapterResultsScene,
      LevelSelectScene,
      GameScene,
      UIScene,
      PauseScene,
      AdventureMenuScene,
      AdventureGameScene,
    ],
  };
}
