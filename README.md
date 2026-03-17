# JustPlay

Repo de juegos virtuales

Prototype hub built with Phaser, TypeScript, and Vite.

## Current slice

- `JustPlay` hub menu that routes into `Keys` or the adventure prototype
- `Keys`: puzzle-platformer with switches, keys, checkpoints, 12 stages, and a 5-life run loop
- `Adventure`: one long top-down action-RPG prototype with class select, combat, enemies, experience, level-ups, attributes, weapons, health, and mana
- Scene architecture split by hub, puzzle game, and adventure mode
- Local progress persistence for unlocked `Keys` stages
- Unit tests for progression logic and Playwright smoke tests for hub navigation

## Commands

```bash
pnpm install
pnpm dev
pnpm build
pnpm test
pnpm test:e2e
```

## Structure

```text
src/
  main.ts
  game/
    config/
    core/
    entities/
    levels/
    scenes/
    systems/
    types/
    ui/
public/
  assets/
    audio/
    images/
    tilemaps/
```

## Notes

- Art and audio are runtime-generated placeholders so the gameplay loop is runnable before the final asset pipeline exists.
- The project is aligned to the PRD/GDD roadmap, but both modes still need real playtest balancing and authored assets.

