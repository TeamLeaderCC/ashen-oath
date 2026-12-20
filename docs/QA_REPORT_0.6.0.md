# ASHEN OATH 0.6.0 — QA Report

## Automated checks

- `npm test`: **43 passed, 0 failed**.
- `npm run check`: passed for `main.js`, `game.js`, `ui.js`, `audio.js`, `persistence.js`, and `game-data.js`.
- Standalone build: generated `dist/ASHEN-OATH-0.6.0-standalone.html` (~2.6 MB).

## Browser smoke test

Headless Chromium rendered the generated standalone HTML inline at two viewport sizes. This tests the client-side artifact and interactions; it is not a live Vercel deployment test.

| Check | Desktop 1440×900 | Mobile 390×844 |
|---|---:|---:|
| Main title screen visible | Pass | Pass |
| Primary CTA visible | Pass | Pass |
| Open The Refuge | Pass | Pass |
| Four roster cards rendered | Pass | Pass |
| Return to title | Pass | Pass |
| Start run → Pact selection → start without Pact | Pass | Pass |
| Game mode reaches `playing` | Pass | Pass |
| Timer advances to 00:08 | Pass | Pass |
| Enemies spawn | 3 observed | 4 observed |
| Kills increment | 5 observed | 4 observed |
| Horizontal overflow | None | None |
| JavaScript page errors | 0 | 0 |
| Console errors | 0 | 0 |

Enemy and kill counts are stochastic observations from an 8-second smoke test, not deterministic balance assertions.

## Visual checks

- Cinematic title splash: full artwork, overlaid wordmark, action hierarchy, stats, and CTA row.
- Hunter roster: different atlas positions verified for Duelist, Warden, Hexer, and Tinkerer.
- Combat Arsenal: five distinct SVG emblems and live keybind/status fields.
- Mobile title: fullscreen modal shell at viewport width; no horizontal overflow.
- In-run mobile: 3:2 arena, joystick, touch actions, and sidebar render without horizontal overflow.

## Remaining QA risks

- Manual human playtesting is still required for combat feel, difficulty, build balance, and run pacing.
- Physical touch devices and gamepads have not been tested in this automated run.
- Cross-browser coverage beyond Chromium has not been completed.
- Full directional animation sets for all characters, all enemy attack/death frames, boss animation, Spirit VFX, and production-recorded audio remain incomplete.
- Vercel deployment was not modified or tested in this release; the user must upload/commit the new build and verify the live deployment separately.

## Release decision

**Browser release candidate — suitable for controlled playtesting, not a final production release.**
