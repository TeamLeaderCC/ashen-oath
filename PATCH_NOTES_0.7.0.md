# ASHEN OATH 0.7.0 — Oathbound Edition

## Animation
- Added 4×4 directional motion sheets for all four hunters.
- Added 8 archetype × 4 phase enemy motion atlas and 3 boss × 4 phase boss motion atlas.
- Added state-aware frame selection for idle, move, wind-up, recovery, attack and dodge presentation.
- Added bounded enemy/boss death dissolve FX, element-specific Spirit orbits, dash ribbon, dagger arc, muzzle flash, boss aura and telegraph ring.
- Corrected class-held weapon rendering so each hunter no longer displays the Duelist revolver by default.

## Sound
- Rebuilt Web Audio engine with compressor, ambient drone, staged motif, Reaper tension layer, and SFX for quickdraw, dash, smoke, turret, healing, Ifrit, Boreas, Raijin, Gaia, soul, execution, boss and victory.
- Sound is procedural synthesis and will not require external music/audio downloads.

## Packaging & QA
- Updated standalone builder to embed all animation/VFX atlases.
- Added regression checks for sprite dimensions, renderer integration, audio stems, weapon presentation and death effects.
- Automated suite: 52 tests (all passing).
- Chromium: desktop and mobile title/run smoke tests, all atlases loaded, four hero render paths exercised, no console/page errors in the smoke window, no mobile horizontal overflow.

## Not a final AAA asset pass
Warden uses a generated directional movement sheet; Hexer/Tinkerer use procedural pose variants; enemy/boss frames are motion/pose atlases. Independent hand-authored attack/hit/dodge/death animation cycles for all entities and recorded/mastered audio remain future production tasks.
