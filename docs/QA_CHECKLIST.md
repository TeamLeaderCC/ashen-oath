# QA Plan & Checklist

Legend: `[x]` means verified by a repeatable automated check in this package; `[ ]` remains a manual/browser/device test.

## Automated checks

- [x] JavaScript module syntax (`node --check`).
- [x] XP curve key points and cumulative total.
- [x] AP/Sigil conversion rates for normal death, mimic, and victory.
- [x] Character, enemy, boss, Spirit, Relic, Pact and Sigil-node registries.
- [x] Character-exclusive Sigil-node effects and Deep Lungs live stamina fields.
- [x] Relative module and static entrypoint references.
- [x] Blood Price minimum maximum-HP floor and reversible penalty record.
- [x] Missing object-pool recovery.
- [x] Particle creation and object reuse.
- [x] Player/enemy projectile pool caps and spawner safety.
- [x] Ifrit volley routed through the capped projectile spawner.
- [x] Imported/local save normalization, invalid character fallback, settings bounds and control uniqueness.
- [x] Unsupported save version rejection.
- [x] Chromium desktop gameplay smoke: timer, enemy coordinates, auto-fire, kills, actor/background images and no page/console errors.
- [x] Chromium 35-minute accelerated timeline through Reaper and Escape portal without runtime exceptions.
- [x] Chromium 390×844 mobile layout has visible touch controls and no horizontal overflow.
- [x] Fixed-arena camera covers the full 960×640 courtyard with the intended 20 px vertical crop and no horizontal scroll.
- [x] Duelist directional walk atlas is loaded; idle state stops animating after movement input is released.
- [x] All four active skills for each of the four playable characters execute under browser smoke test.
- [x] Terminal death/victory state stops later update phases in the same simulation tick.
- [x] Killing a non-current boss does not clear the active boss/Reaper HUD reference.
- [x] Save import updates live settings/control bindings and rejects files above 256 KB.
- [x] Meta-upgrades cannot be purchased above Rank 50.
- [x] Arena/actor asset files exist and are referenced by the build.
- [ ] Full manual gameplay DOM integration on the deployed Vercel URL.
- [ ] Automated visual regression screenshots across desktop/mobile viewports.

## Functional playtest

- [ ] Fresh save starts at Title; local save persists after reload.
- [ ] Start without Pact; start with one/two Pact; refuse all optional Pacts.
- [ ] Keyboard movement, diagonal normalization, remapping and conflict rejection.
- [ ] Touch joystick, touch dodge, skill buttons and held interaction.
- [ ] Gamepad axes, dodge, 1–4 skills, interact and pause.
- [ ] Auto-fire prioritizes boss/Archer/Hexcaller/elite appropriately.
- [ ] Dagger attacks only in contact range and applies Bleed.
- [ ] Dodge consumes stamina, cooldown, i-frame and directional movement.
- [ ] Perfect Dodge triggers only when a live enemy attack/projectile intersects during timing window; at most once per dodge.
- [ ] Riposte counter selects attacker or nearby enemy; normal dodge does not counter.
- [ ] Dash path/finisher damages each target at most once per dash.
- [ ] Each character skill kit and passive; skill 3 at Level 5 and skill 4 at Level 10.
- [ ] Spirit max three, max level ten, level-up cards and reroll.
- [ ] Each Spirit role, synergy and level-10 evolution.
- [ ] Every Relic effect and character-exclusive loot filter.
- [ ] All enemy AI: melee, charge, ranged, shield, support, explode, phase and slam.
- [ ] Boss phases/affixes; verify unresolved earlier bosses remain readable when later scheduled bosses/Reaper enter, and active boss HUD always points to the correct live entity.
- [ ] Stage Rank and Spawn Director composition by stage.
- [ ] True Shrine compass/minimap, 60s lifetime, upgrade, Sigil nodes, bank and suspend.
- [ ] Mimic unlock after 10m, absent from compass/minimap, warning and cancel window.
- [ ] Summoning Mark: free/paid, prices visible, pity after two non-Epic contracts.
- [ ] Blood Price restoration, Fatigue, Hunted expiry, Tithe, Silence cleanup at next Shrine.
- [ ] Pact values match actual penalty and run Ember multiplier.
- [ ] Boss guaranteed Mark.
- [ ] Reaper, portal Escape and Final Bell/Slay.
- [ ] Death summary, cause, tips, Embers ledger and unlock progress.
- [ ] Save export/import, corrupt JSON rejection, suspend resume consumes suspend slot.

## Balance and accessibility

- [ ] Average level at minutes 5/10/15/20/30.
- [ ] Duelist damage sources and survivability; compare all four characters.
- [ ] Spirit pick rate, level 1/5/10 contribution and win rate.
- [ ] Death causes; unfair-hit review; telegraph durations at 30/60/120 FPS.
- [ ] Screen shake off, reduced flashes, color assistance, text scale.
- [ ] Contrast, color-independent state cues, focus order and keyboard navigation.
- [ ] Audio sliders/mute; AudioContext unlock/resume; no runaway intervals.

## Performance and compatibility

- [ ] Test 25/50/100/150 active enemies.
- [ ] Test player/enemy projectile caps and particle cap.
- [ ] Check projectile tunneling at ×4.
- [ ] Test Chrome, Edge, Firefox current stable versions.
- [ ] Test 1366×768, 1920×1080, 1024×768, 390×844.
- [ ] Review crowd readability at 50/100/150 enemies on the fixed arena; ensure telegraphs, enemy sprites, pickups and HUD remain distinguishable.
- [ ] Test low-power laptop and mobile touch device.
- [ ] Test background/foreground tab transition and auto-pause.
- [ ] Test Vercel deployment on `/` and direct reload.
