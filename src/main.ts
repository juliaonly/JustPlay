import Phaser from 'phaser';

import './styles.css';
import { createGameConfig } from './game/config/gameConfig';

declare global {
  interface Window {
    __JUSTPLAY__?: Phaser.Game;
  }
}

const game = new Phaser.Game(createGameConfig('app'));

window.__JUSTPLAY__ = game;

export default game;
