# QA Report — ASHEN OATH 0.3.1

Date: 2026-12-20

## Defects found and fixed

| Severity | Defect | Fix |
|---|---|---|
| P0 | `particlePool`, `playerShotPool`, and `enemyShotPool` were used with `.pop()` before initialization | Initialize in `Game` constructor; add `ensureObjectPools()` before update/spawn; pool arrays are instance-owned rather than part of save snapshots |
| P0 | `spawnEnemy()` calculated `x/y` but omitted them from the enemy object | Add `x,y` to the spawned entity; test all eight enemy archetypes and chase movement |
| P1 | Ifrit volley pushed directly into `playerShots`, bypassing the pool and projectile cap | Route all Ifrit shots through `spawnPlayerShot()` |
| P1 | Suspend JSON duplicated `boss`/`reaper` references separately from the enemy array | Sanitize restored entities and re-link boss/reaper by stable ID to the single live enemy object |
| P1 | Imported save/settings could contain invalid character IDs, out-of-range values or duplicate control mappings | Normalize save/import data, clamp settings/stats/upgrades, validate unlocks, and reject keybind collisions |
| P2 | HUD DOM was rebuilt on every simulation frame | Throttle ordinary HUD refresh to 10 Hz; direct state transitions still refresh immediately |
| P1 | Enemy Bloat/Boss explosions could damage and kill boss entities; the Reaper could die without player input | Preserve chain reactions among regular mobs but exclude boss targets from enemy-originated explosion damage |
| P2 | Keyboard remapping could retain duplicate actions when a key matched an existing default mapping | Check candidate keys against every other action before committing a remap |
| P2 | Favicon path was not present, producing a 404 | Add local SVG favicon and use it from the root entrypoint |
| P2 | Save export revoked its Blob URL immediately after click | Append/click/remove anchor and defer URL revocation by 1 second |
| P2 | Existing AudioContext could remain suspended after returning to the page | Resume an existing suspended context on the next user interaction |

## Automated checks

- `npm test`: **25/25 passed**.
- `npm run check`: all application JavaScript modules pass `node --check`.
- Python standalone builder: completed and generated a self-contained HTML file.
- ZIP structure/integrity: verified after packaging.

## Chromium runtime checks

Executed the actual application modules and inline assets in a headless Chromium DOM harness:

- Fresh Title → start run → gameplay: passed.
- Approximately 12 seconds of live gameplay: timer advanced, enemies spawned with finite coordinates, player auto-fire produced shots, and kills increased.
- Particle, actor atlas and arena background all loaded.
- Skill 1/2 activation, archer ranged attack path, and keybind collision rejection: passed.
- First boss event at simulated 5:00: Gravewarden spawned with finite coordinates.
- 390×844 mobile viewport: mobile controls visible, no horizontal overflow, no page errors.
- Accelerated 35-minute simulation using 21,000 × 0.1-second update steps: reached Stage VI / Rank 3, all five pre-Reaper boss time marks, Reaper active and Escape portal active; 60 regular enemies, 16 enemy projectiles and 66 particles remained within caps; all enemy coordinates were finite and no uncaught page errors occurred. Bosses were protected from enemy-originated explosion chain damage so the Reaper could not be defeated without player input. The simulation used very high player HP and disabled player attacks, so it verifies timeline/runtime integrity, not difficulty or balance.
- Desktop/mobile smoke screenshots were captured during the test run.

## What this does not certify

This report does not claim that no possible bug remains. It does not replace a 30-minute human playtest, real production Vercel deployment check, Firefox/Safari checks, real gamepad/touch-device checks, low-end hardware profiling, or balance tests with normal player damage and survival values. The art atlas provides distinct character/enemy poses and light bobbing; full directional sprite animation is still a production task. Audio remains synthesized placeholder feedback.

## Release recommendation

Use 0.3.1 as the corrected browser prototype for further playtesting. Do not label it a final/production release until all manual items in `QA_CHECKLIST.md` are completed.
