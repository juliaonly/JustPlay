export const MAX_KEYS_LIVES = 5;

export interface KeysRunState {
  activeRun: boolean;
  currentLevelIndex: number;
  livesRemaining: number;
  maxLives: number;
}

function createDefaultState(): KeysRunState {
  return {
    activeRun: false,
    currentLevelIndex: 1,
    livesRemaining: MAX_KEYS_LIVES,
    maxLives: MAX_KEYS_LIVES,
  };
}

class KeysSession {
  private state: KeysRunState = createDefaultState();

  getState(): KeysRunState {
    return { ...this.state };
  }

  hasActiveRun(): boolean {
    return this.state.activeRun && this.state.livesRemaining > 0;
  }

  startRun(levelIndex = 1): KeysRunState {
    this.state = {
      activeRun: true,
      currentLevelIndex: levelIndex,
      livesRemaining: MAX_KEYS_LIVES,
      maxLives: MAX_KEYS_LIVES,
    };

    return this.getState();
  }

  setCurrentLevel(levelIndex: number): KeysRunState {
    this.state.currentLevelIndex = levelIndex;
    return this.getState();
  }

  loseLife(): KeysRunState {
    if (!this.state.activeRun) {
      this.startRun(this.state.currentLevelIndex);
    }

    this.state.livesRemaining = Math.max(0, this.state.livesRemaining - 1);

    if (this.state.livesRemaining === 0) {
      this.state.activeRun = false;
    }

    return this.getState();
  }

  advance(nextLevelIndex: number | null): KeysRunState {
    if (nextLevelIndex === null) {
      this.reset();
      return this.getState();
    }

    this.state.activeRun = true;
    this.state.currentLevelIndex = nextLevelIndex;
    return this.getState();
  }

  reset(): KeysRunState {
    this.state = createDefaultState();
    return this.getState();
  }
}

export const keysSession = new KeysSession();
