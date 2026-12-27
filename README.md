# SWARAJYA — Ganimi Kava

A mobile-first historical action-adventure prototype built with React, Phaser 3, TypeScript and Vite.

## Requirements

- Node.js 18 or newer
- npm

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

Deploy the project root to Vercel using the Vite preset. Build command: `npm run build`; output directory: `dist`.

## Controls

- Touch: on-screen joystick and action buttons
- Keyboard: WASD / arrow keys to move, Space / J to act, Escape to pause

## Project structure

- `src/game/scenes`: Phaser scenes and gameplay
- `src/game/world.ts`: world, forts, districts, camps and temples
- `src/game/campaign.ts`: campaign and mission data
- `src/components`: React HUD, menus and touch controls
- `public/images` and `public/music-original`: game assets

This is a 2D Phaser game project. It does not currently contain a 3D skeletal animation or GLB rendering pipeline.
