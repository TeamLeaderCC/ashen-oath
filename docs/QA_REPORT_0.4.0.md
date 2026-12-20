# QA Report — ASHEN OATH 0.4.0

**Build:** 0.4.0 Release Candidate  
**Date:** 20 December 2026  
**Scope:** code regression checks, static/module validation, Chromium runtime smoke, accelerated run timeline, responsive viewport.

## Results

| Check | Result | Notes |
|---|---:|---|
| JavaScript syntax/module checks | PASS | `npm run check` |
| Automated unit/regression tests | PASS | 36/36 via `npm test` |
| Standalone build | PASS | Single HTML output with embedded images and modules |
| Browser boot/title | PASS | Chromium standalone build |
| Duelist walk atlas | PASS | PNG 256×256 RGBA, 4×4 cells; asset load verified |
| Arena/actor assets | PASS | Arena, actor atlas and Duelist sheet load in browser |
| Enemy spawn | PASS | Enemy entities have finite coordinates |
| Auto-fire and kills | PASS | Observed during ~14 s smoke run |
| Keyboard movement | PASS | Player X position changes while D is held; idle flag clears after release |
| Active skills | PASS | Slots 1–4 exercised for Duelist, Warden, Hexer and Tinkerer |
| Console/page errors | PASS | No uncaught page errors or Console errors in smoke run |
| Long timeline | PASS | 2,100 simulated seconds; Stage VI, Rank 3, Reaper and portal reached |
| Runtime caps | PASS | Enemy count ≤150, XP orbs ≤450, projectiles and particles remained finite and bounded by configured caps |
| Mobile viewport | PASS | 390×844; touch controls visible, Duelist asset loaded, no horizontal overflow |

The long timeline uses an accelerated simulation loop; it is not a 35-minute human play session. The skill test exercises each skill method with a controlled test target; it is not a complete human balance evaluation.

## Bugs addressed in 0.4.0

1. Simulation previously continued to run later sub-systems in the same frame after death/victory. Added terminal-mode guards between each phase and inside enemy/projectile loops.
2. When multiple bosses coexisted, killing an older boss could set the active boss pointer to `null`. `killEnemy()` now clears the pointer only when the killed entity is the referenced active boss.
3. Imported save data changed the persisted save but could leave session controls/audio/accessibility stale. Import now updates all live configuration and enforces a 256 KB input limit.
4. Meta-upgrades could be purchased after the normalization cap of Rank 50. The purchase path and UI now prevent over-cap purchases.
5. Duelist movement animation could continue after key release because the last direction vector doubled as movement state. Movement state is now tracked separately.
6. The arena image was scaled across a much larger world than the visible camera, showing only a plain center floor. The world was resized to the fixed arena footprint so the complete gothic courtyard reads during play.
7. Enemy snapshot restoration now validates entity types, numeric values, AI modes, positions, and effect collections to prevent malformed suspend state from propagating invalid values.

## Remaining manual release gates

- Real-device touch and gamepad checks.
- Chrome, Edge, Firefox stable versions on desktop and mobile.
- Human playtests of all four characters and every Spirit/Relic/Pact combination.
- Balance calibration for damage, survivability, spawn pressure, boss phases and economy.
- 60/120/144 FPS telegraph fairness and low-power hardware performance.
- AudioContext lifecycle, mute and volume checks on physical devices.
- Accessibility review: contrast, reduced flashes, screen shake, text scale, focus order and color-assist.
- Browser save persistence, export/import with real files, suspend/resume after reload.
- Vercel deployment from the user's GitHub repository.

**Release assessment:** suitable for expanded browser playtesting; not yet approved as a production release.
