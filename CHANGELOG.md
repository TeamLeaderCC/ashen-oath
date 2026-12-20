# Changelog

## 0.6.0 — Ascended Edition

- Replaced the generic information-card title modal with a fullscreen cinematic gothic title screen and primary action hierarchy.
- Added a full-bleed cathedral title artwork, new typographic identity, progress records, and responsive desktop/mobile title composition.
- Rebuilt The Refuge as an illustrated four-hunter roster with distinct sprite-atlas crops, unlock states, passive identity, and action buttons.
- Rebuilt the character Combat Kit as Combat Arsenal with SVG ability emblems, dynamic keybinds, cooldown/level states, and auto-fire note.
- Hid the app shell under title mode and restored it cleanly when other modals open or the run starts.
- Added visual regression tests for title, title artwork, distinct hunter portraits, ability icon structure, and title-mode lifecycle.
- Automated suite: 43/43 passed; Chromium desktop/mobile smoke tests had no page or console errors and no horizontal overflow.

## 0.3.0

- Reorganized the premium roguelite into separate data, core, UI, audio and persistence modules.
- Implemented distinct playable kits/passives for Duelist, Warden, Hexer and Tinkerer.
- Added unique character Sigil node pairs.
- Added enemy attack telegraphs/AI patterns, boss patterns/affixes and Reaper Escape/Slay flow.
- Added Spirit synergies/evolutions, relic effects, true Shrine/mimic, Summoning Marks, pity protection, Pact economy and Embers conversion.
- Added local save export/import, Shrine suspend/resume, keyboard remapping, touch/gamepad controls and accessibility settings.
- Added responsive static-site/Vercel project structure and design/technical/QA documentation.
- Corrected one-target-per-dash hit tracking, Pact damage stacking, Hunted timer restoration, Blood Price restoration, seed replay Pact retention, Boreas lane visualization and class-specific Relic loot.
- Added generated Web Audio ambience with Stage/Reaper intensity changes.
- Fixed the game-data module path so the browser can load the game module from the root static site.
- Fixed Deep Lungs so it upgrades the actual stamina fields used by gameplay.
- Expanded automated checks to exercise character Sigil-node effects, Blood Price bounds and relative module resolution.

## 0.3.1

- Fixed missing particle, player-shot and enemy-shot object-pool initialization.
- Fixed `spawnEnemy()` omitting the calculated `x/y` coordinates, which created enemies with undefined positions.
- Re-linked boss/Reaper object references on suspend restore and sanitized malformed saved entities.
- Throttled HUD DOM refresh to 10 Hz instead of rebuilding it every simulation frame.
- Fixed enemy blast chain damage so regular mobs can chain-react but enemy explosions cannot auto-kill boss entities.
- Fixed keyboard remapping conflict detection so a key already assigned to another action is rejected.
- Added defensive pool/array initialization before combat updates and projectile spawning.
- Routed Ifrit's fire volley through the capped player-projectile pool.
- Normalized local/imported save data and hardened suspend snapshot hydration.
- Added a gothic arena environment image and a 12-cell pixel-art actor atlas (four playable characters and eight regular enemy types).
- Improved player/enemy rendering, boss telegraph readability, title backdrop and responsive gothic UI styling.
- Added runtime tests for object pool recovery, particle reuse, projectile caps, Ifrit projectile routing and save sanitization.


## 0.4.0

- Resized the world to a fixed 960×640 gothic courtyard with a 960×600 viewport so the arena environment stays visible during combat.
- Added a 4×4 directional Duelist walk sheet (four directions, four frames per direction), explicit movement/idle state, and faster dodge animation sampling.
- Increased player/enemy/boss sprite scale and added enemy hit flash/health bars, player muzzle flash and dagger slash feedback.
- Added stage color grading and animated torch bloom.
- Stopped simulation sub-systems immediately after terminal death/victory state.
- Preserved the active boss reference when a different/older boss dies; made boss IDs deterministic from run seed/time.
- Expanded suspend snapshot sanitization for entities, projectiles, particles, orbs, zones, shrines, marks and chests.
- Updated live controls/audio/accessibility after save import; reject import files larger than 256 KB.
- Enforced permanent-upgrade Rank 50 cap and rejects unknown/underfunded purchases.
- Preserved 16:10 canvas ratio on mobile and tightened compact HUD copy.
- Added release regression tests and documented browser/long-timeline/mobile QA.


## 0.6.0 — Premium Visual Update
- Replaced the 12-character actor atlas with a higher-detail, color-consistent 4×3 roster atlas.
- Enlarged and restored color on enemy silhouettes; strengthened grounding shadows and player aura.
- Increased game viewport to 960×640 (3:2) to match the arena world and remove vertical crop.
- Added a clickable desktop combat ability dock with live keybind/cooldown/lock states.
- Refined battlefield contrast, player readability, damage number hierarchy, and premium UI styling.


## 0.7.0 — Oathbound Edition

### Animation and feedback
- Added a unified 4×4 directional motion sheet pipeline for Duelist, Warden, Hexer and Tinkerer.
- Added four-phase locomotion atlases for eight enemy archetypes and a dedicated boss motion atlas for Gravewarden, Bone Matriarch and Reaper.
- Added element-specific Spirit orbit visuals, boss aura/phase ring, improved telegraph pulses, hit flash, dash trail, dagger arc, class-specific held weapons and shield/guard rings.

### Audio
- Rebuilt AudioEngine with a compressor, filtered layered drone, staged note sequence, Reaper tension layer, and expanded SFX for dash, quickdraw, smoke, turret, healing, Soul Lance, execution and elemental Spirits.
- All music and SFX are original procedural synthesis; no third-party audio files are required.

### Packaging
- Standalone build now embeds all motion and VFX atlases for browser-only upload.
- Added 0.7.0 animation/audio regression tests and documentation.
