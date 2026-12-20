# Production Roadmap

## Current package: Prototype 0.3.0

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

Produce final Duelist, first three enemies, Gravewarden, Ifrit/Boreas, Shrine and Mark assets. Add proper sprite atlas, frame animations, authored SFX and one arena music loop with licenses.

### M5 — Full Area 1 content

Expand encounter director, all affixes, boss attack variants, shrine and contract events, tutorial clarity, and death recap.

### M6 — Release engineering

Add reliable save migration/backups, crash-safe session behavior, performance profiles, accessibility review, analytics opt-in/privacy disclosure, store packaging, legal asset inventory and release QA.

## Scope guardrails

Do not add additional characters, 20+ enemies, multiplayer, online accounts or monetization until the combat and run gates pass. The goal is not the largest content list; it is a coherent and replayable first area.
