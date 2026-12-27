# SWARAJYA Ver1 — Code Review & Fix Notes

## Fixed in this pass

1. Restored the missing world API imported by `GameScene`: `PLAYER_START`, `fortGate()` and `districtAt()`.
2. Corrected the player spawn to begin outside the home fort's south gate.
3. Fixed the `GameInputPlugin` import to point to the existing `UserGameInput.ts` module.
4. Corrected all sound/music URLs to the actual `public/music-original/` directory.
5. Corrected enemy art paths to the existing Mughal unit images.
6. Rebuilt the missing `HUD` export. The original `HUD.tsx` ended after helper components and did not export the component imported by the app. The replacement HUD reads scene-emitted stats and provides health, posture, gate, mission, boss, travel, map, pause and ability UI.
7. Changed the initial React game state to `loading` so the gameplay HUD does not appear before Phaser has completed asset loading.
8. Prevented the first mobile gesture from attempting to play the entire sound bank at once.
9. Removed an avoidable array allocation from the mounted-player movement update loop.
10. Updated the page title/description and added project setup/deployment documentation.

## Static checks performed

- Checked every referenced `images/` and `music-original/` file against the ZIP's `public/` directory: no missing references remain.
- Checked relative source imports: fixed the missing `useGameInput` path.
- Parsed/transpiled all `.ts` and `.tsx` source files with the installed TypeScript compiler: no syntax diagnostics.

## Not verified

A full `npm run build` and browser/device playtest could not be completed in this environment because the project dependencies were not installed and `npm install` did not complete. The standalone `tsc` attempt therefore reported missing React/Phaser/MUI packages; those are environment/dependency-resolution errors, not a successful typecheck. Install dependencies and run the production build before deploying.

## Important engine-scope finding

This ZIP is a **2D Phaser 3 game**, not a 3D engine project. The world is drawn with Phaser Graphics and the characters are 2D image sprites. The archive contains no `.glb`, `.gltf`, `.fbx`, skeletal rigs, bone animation clips, or 3D renderer. It therefore cannot yet deliver the requested realistic 3D character movement, facial animation, sword animation, or 3D fort environments. Those require a separate 3D asset/rendering and animation pipeline (for example Three.js or Babylon.js with rigged models), not just a code cleanup of this Phaser project.

## Remaining production work

- Install dependencies and pass `npm run build` in CI.
- Run browser tests for boot/loading, touch controls, pause/resume, restart, map freeze/unfreeze, combat, boss fights and game-over.
- Test on the target Android device for frame rate, heat, touch latency and memory over a sustained session.
- Add persistence if campaign progress must survive reloads; the current game state is runtime state, not a complete save system.
- Add real 3D characters/rigs and animation pipeline if 3D realism remains the target.
