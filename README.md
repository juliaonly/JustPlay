# JustPlay

Repo de juegos virtuales

Starter project for a desktop-first 2D puzzle-platformer built with Phaser, TypeScript, and Vite.

## Current slice

- Phaser + TypeScript + Vite project scaffolded inside `C:\Zackompany\JustPlay`
- Scene architecture split into boot, preload, menu, level select, gameplay, UI, and pause
- Graybox entities for player, doors, switches, keys, checkpoints, hazards, exit, and movable boxes
- Twelve prototype levels defined as data, not hardcoded inside the scene
- Local progress persistence through `localStorage`
- Unit tests for progression logic and a Playwright smoke test for scene navigation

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
- The project is aligned to the PRD/GDD roadmap and is ready for the next pass on Tiled maps, authored art, and deeper level iteration.

