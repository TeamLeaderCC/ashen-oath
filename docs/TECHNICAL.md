# Technical Design — ASHEN OATH

## Runtime

- Native ES modules; no framework or runtime dependencies.
- Canvas 2D renderer at logical resolution 960×600; CSS scales it responsively.
- World size 960×640; canvas viewport 960×600. Camera origin is clamped to (0,20), creating a fixed-arena presentation with no scrolling. Spawn positions clamp to arena bounds.
- Browser APIs: Canvas 2D, requestAnimationFrame, localStorage, Web Audio, Pointer Events, Gamepad API.

## Modules

| File | Responsibility |
|---|---|
| `index.html` | Vercel entrypoint, canvas, HUD, sidebar, modal and mobile controls |
| `css/main.css` | Layout, responsive HUD, game panels and accessibility appearance |
| `data/game-data.js` | Constants and declarative characters, enemies, bosses, Spirits, Relics, prices, cards, Sigil nodes |
| `js/main.js` | Bootstraps UI and Game; exposes a small `window.ashenOath` handle |
| `js/game.js` | State machine, fixed-step loop, input, combat, AI, world events, progression, rendering |
| `js/ui.js` | Modal routing, HUD, cards, toast, kit labels |
| `js/audio.js` | Procedural Web Audio SFX and ambient music layers |
| `js/persistence.js` | Versioned local save, suspend, export/import |
| `js/utils.js` | Clamp, vector math, geometry/collision helpers and formatting |

## Game loop

- `requestAnimationFrame` drives rendering.
- Simulation uses a fixed step of 1/60 second, a frame-delta clamp of 0.1 seconds, and a maximum of 32 simulation steps per visual frame.
- Speed toggle ×1/×2/×4 multiplies accumulated simulation time for test runs.
- Projectile collision uses swept segment-circle checks to reduce tunneling at higher simulation speeds.

## Performance guardrails

- Maximum 150 active enemies, 450 XP orbs, 320 player projectiles, 320 enemy projectiles, and 700 particles. Boss arrival can replace the farthest common mob to preserve the hard enemy cap.
- Object pools are used for player projectiles, enemy projectiles, and particles. Enemy entity pooling/spatial partitioning is future optimization work.
- Stage spawn pacing and projectile/entity caps are safeguards, not a performance guarantee. Profile on target devices.

## Determinism

- Each run has a 32-bit LCG seed; gameplay random decisions route through `Game.random()` / `randomRange()` / `pick()`.
- Replay Seed retains the previous run seed and Pact selection.
- A new run seed is generated from browser timing; boss entity IDs derive from run seed and simulation time, so IDs remain stable within the same replay seed.
- Audio noise uses non-seeded random noise and does not influence simulation.

## Save model

- localStorage key: `ashen-oath-save-v1`.
- Save version: 1. Stores Embers, unlocked/selected characters, permanent upgrades, settings, controls, run stats, pity flag, tutorial state, and optional Shrine suspend snapshot.
- Export/import uses JSON file (maximum import size 256 KB). There is no cloud sync or cross-device account.
- Suspend is one slot and can only be created at a true Shrine. Resume clears the slot before loading to reduce reload-based reroll abuse.

## Deployment

- Static hosting: root `index.html`, relative asset paths.
- Vercel: Framework Other, Root Directory `.`, no build command, Output Directory `.`.
- `vercel.json` sets basic response headers. No server function or API route required.

## Extension notes

- Add/adjust character, enemy, boss, Spirit, Relic, price, card and Sigil node data in `data/game-data.js` first.
- New enemy behavior still needs a behavior branch in `updateEnemies()` / `executeEnemyAttack()`.
- New status effects should have one canonical application/update/damage path rather than custom timers spread over abilities.
- New UI actions should be delegated through `UI` or `handleBodyAction()` and should have testable state transitions.

## 0.7.0 render/audio additions

- Hero sheets: `assets/sprites/{duelist,warden,hexer,tinkerer}-walk.png` (256×256 RGBA, 64px cells).
- Enemy atlas: `assets/sprites/enemy-walk-atlas.png` (256×512, 8 rows × 4 frames).
- Boss atlas: `assets/sprites/boss-motion-atlas.png` (256×192, 3 rows × 4 frames).
- Spirit glyph atlas: `assets/sprites/spirit-vfx-atlas.png` (256×256, 4 rows × 4 frames).
- Web Audio engine is procedural; it requires a user gesture before playback and gracefully no-ops if Web Audio is unavailable.
