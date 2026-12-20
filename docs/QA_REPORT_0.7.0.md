# ASHEN OATH 0.7.0 — QA Report

**Release:** Oathbound Edition · Browser Release Candidate  
**Verification date:** 20 December 2026

## Automated checks

| Check | Result |
|---|---:|
| `npm test` | **52 / 52 passed** |
| `npm run check` | **Passed** |
| Standalone build | **Passed** |
| Standalone HTML module boot | **Passed in Chromium** |

Coverage includes progression/economy data, character registries, enemy/boss spawning coordinates, object-pool safety, suspend normalization, boss reference behavior, projectile caps, terminal-state guards, save import, animation-atlas dimensions, class-specific rendering, Spirit VFX, audio cue presence and standalone atlas embedding.

## Chromium smoke checks

Tested the built one-file standalone HTML in headless Chromium using a desktop viewport (1440×900) and a mobile viewport (390×844).

| Scenario | Result |
|---|---|
| Title screen and Oathbound version label | Passed |
| Cinematic title background loads from embedded data URI | Passed |
| All four hero motion sheets load | Passed |
| Enemy, boss and Spirit atlases load | Passed |
| Start run from title/Pact flow | Passed |
| Run mode becomes `playing`; timer advances and enemies spawn | Passed |
| Warden, Hexer, Tinkerer and Duelist render paths exercised | Passed |
| Reaper boss spawn, four-Spirit render, death dissolve and all four hero render paths stress check | Passed |
| Procedural audio cues invoked; AudioContext reached `running` after user gesture | Passed |
| JavaScript page errors / console errors during smoke window | None observed |
| Mobile horizontal overflow | None observed |

The run smoke window was approximately 5–6 seconds. It is a boot/combat check, not a human 30-minute playtest or a balance certification.

## New visual/audio work

- Hero directional atlases: Duelist, Warden, Hexer, Tinkerer.
- Eight-archetype enemy motion atlas; three-row boss motion atlas.
- Spirit VFX glyph atlas and distinct orbit/element rendering.
- Dash ribbon, dagger arc, muzzle flare, shield/guard rings, telegraph pulse, boss aura and enemy dissolve FX.
- Class-specific held weapon silhouettes.
- Original procedural Web Audio score with layered ambient drone, a stage progression motif and Reaper tension layer; expanded ability/elemental SFX.

## Known production limitations

- Warden's sheet is generated; Hexer/Tinkerer use procedural pose variants from their portrait art. These are motion atlases for the browser RC, not final hand-drawn full animation sets.
- Bespoke attack, hit, dodge/cast and death animation cycles for every enemy and boss remain future art work.
- Music and SFX are browser synthesis, not recorded, mixed or mastered studio assets.
- Real controller hardware, real-device mobile performance, low-end GPU profiling, accessibility review and human balance/playtest sessions remain outstanding.

**QA status:** Automated and short browser smoke checks passed. This package is a playable release candidate, not a production-certified or AAA-final game.
