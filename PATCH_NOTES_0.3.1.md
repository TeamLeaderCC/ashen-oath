# ASHEN OATH 0.3.1 — Patch Notes

## Runtime fixes

- Initialized particle, player projectile and enemy projectile pools before any combat update.
- Added defensive recovery for missing runtime pools/arrays.
- Fixed enemy creation to write the calculated world coordinates into each enemy object; this was the reason the original build could show a timer while the arena remained empty.
- Fixed Ifrit projectiles to use the same capped object-pool path as other player shots.
- Protected boss entities from enemy-originated blast chain damage so horde explosions cannot defeat the Reaper without player input.
- Re-linked boss and Reaper references after JSON suspend restoration, and filtered malformed/out-of-bounds snapshot entities.
- Normalized local/imported save fields and key mapping to avoid invalid characters, values and duplicate bindings.
- Throttled HUD refresh to 10 Hz and fixed favicon/save-export handling.
- Added AudioContext resume handling for returning from a suspended browser context.

## Visual overhaul

- Added a gothic top-down arena image instead of the plain grid field.
- Added a 12-cell pixel-art pose atlas for the four playable characters and eight regular enemy archetypes.
- Added sprite shadows/bobbing, enemy attack rings, elite labels, boss HP frames, player dodge afterimage/glow, projectile streaks, ember ambience and a vignette layer.
- Updated HUD, panels, buttons, modal, typography, borders and mobile layout to a darker, more legible gothic palette.
- Kept procedural fallback rendering if an asset fails to load.

## Validation

- 25 automated tests pass.
- JavaScript syntax checks pass.
- Headless Chromium desktop smoke: enemies spawn, auto-fire/kill loop progresses, actor/background assets load and Console/page errors are empty.
- First boss event and Gravewarden projectile volley verified.
- Accelerated 35-minute timeline reaches Stage VI, Reaper and Escape portal with capped arrays and finite enemy coordinates.
- 390×844 mobile layout: touch controls visible, no horizontal overflow.

## Still not production-final

This patch improves the prototype but does not provide full directional frame animation or final recorded/licensed music and sound effects. Real-device gamepad/touch checks, browser compatibility and balance playtests still need to be completed. See `docs/QA_REPORT_0.3.1.md` and `docs/QA_CHECKLIST.md`.
