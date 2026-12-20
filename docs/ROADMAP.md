# Production Roadmap

## Current package: Oathbound Edition 0.7.0 Release Candidate

Implemented as playable scaffolding:
- Combat loop, four characters, four Spirit, stat cards, Relics, enemy AI, three boss profiles, Shrine/Mimic, Mark contracts, AP/Sigil/Embers, Pacts, Hub, save, settings, audio synthesis, input adapters, responsive layout.
- Root `index.html`, Vercel static config, tests and production documentation.

## Next milestones

### M1 — Browser integration QA

Complete manual browser/device checklist, fix UI/input/state-transition regressions, verify local save and Vercel route handling.

### M2 — Combat feel pass

Playtest dodge window, wind-up and recovery timing, dagger risk/reward, enemy spacing, boss readability, hit-stop/audio mix. Lock a combat acceptance gate before adding content.

### M3 — Balance pass

Use run telemetry and repeated seeds to tune XP, spawn rate, boss HP, Spirit scaling, relic rarity, mimic odds, Pact multiplier and Embers economy.

### M4 — Art/audio vertical slice

Complete frame animations for Warden/Hexer/Tinkerer and all enemy archetypes; produce unique Gravewarden/Reaper and Spirit VFX sets, additional environment tiles/props, authored/licensed SFX and one arena music loop.

### M5 — Full Area 1 content

Expand encounter director, all affixes, boss attack variants, shrine and contract events, tutorial clarity, and death recap.

### M6 — Release engineering

Add reliable save migration/backups, crash-safe session behavior, performance profiles, accessibility review, analytics opt-in/privacy disclosure, store packaging, legal asset inventory and release QA.

## Scope guardrails

Do not add additional characters, 20+ enemies, multiplayer, online accounts or monetization until the combat and run gates pass. The goal is not the largest content list; it is a coherent and replayable first area.


## 0.7.0 completed production slice
- Directional hero motion atlases and procedural movement cadence for all four hunters.
- Enemy/boss motion atlases, Spirit orbit VFX, death dissolve, and class-specific combat presentation.
- Stage-aware original procedural soundtrack and expanded ability/elemental sound effects.
- Desktop/mobile Chromium smoke pass and standalone packaging.

## Next production gate (not included yet)
1. Commission/draw independent attack, hit, dodge, cast, death and 8-direction animation frames for every hunter, 8 mobs and 3 bosses.
2. Replace procedural audio placeholders with mastered music stems, recorded SFX, mix bus, and accessibility options.
3. Add browser gamepad matrix, real-device mobile testing, 30-minute human playtests and data-driven balance revisions.
4. Run full performance profiling on low-end devices and tune crowd/effect quality tiers.
