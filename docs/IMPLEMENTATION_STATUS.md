# Implementation Status — ASHEN OATH 0.7.0

**Release:** Oathbound Edition · browser release candidate

## Implemented in this package
- Four playable hunters with directional 4×4 motion atlases. Duelist has the original authored directional sheet; Warden uses a generated directional sheet; Hexer/Tinkerer use procedural pose variants derived from their portrait art.
- Eight enemy archetypes have a four-phase motion atlas; three bosses have a dedicated boss motion atlas. Runtime frame selection responds to chase, wind-up and recovery states.
- Spirit VFX atlas with distinct Ifrit, Boreas, Raijin and Gaia orbit/element presentation.
- Player combat animation states, class-specific held weapon rendering, dash trail, dagger arc, muzzle flash, shield ring, boss aura/telegraph and enemy dissolve effects.
- Procedural Web Audio soundtrack with layered ambient drone, stage-specific motif and Reaper tension stem; expanded synthesized SFX for combat abilities and elemental events.
- Browser standalone packager embeds the title/arena art and every new animation/VFX atlas.
- Existing game systems remain present: 30-minute run, six stages, shrines, bosses, Reaper, four Spirits, Relics, pacts, hub, permanent upgrades, save/import and suspend/resume.

## Automated verification
- `npm test`: all tests pass (see `QA_REPORT_0.7.0.md`).
- `npm run check`: all JavaScript entry files pass Node syntax checks.
- Chromium smoke: desktop and mobile title/run path checked; all hero, enemy, boss and Spirit atlases loaded; no page errors or console errors during the smoke window; mobile has no horizontal overflow.

## Honest remaining production work
- The current Warden/Hexer/Tinkerer sheets use generated or procedural pose variants. They are not yet final frame-by-frame animations with independently authored attack, hit, dodge, death and all eight directional facings.
- Enemy and boss motion atlases provide four-phase movement/pose cadence; bespoke attack and death sequences for every archetype still need a dedicated animation pass.
- Sound is synthesised procedurally in Web Audio. A mastered soundtrack, recorded/commissioned one-shots, mixing and platform loudness checks are not included.
- Controller hardware diversity, real-device mobile performance, 30-minute human playtests, balance and accessibility review remain release-gate work.

This is a substantially expanded browser RC, not a claim of a finished AAA or production-certified game.
