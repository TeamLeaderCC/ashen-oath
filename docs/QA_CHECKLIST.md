# QA Plan & Checklist

Legend: `[x]` means verified by a repeatable check in this package; `[ ]` remains a manual/browser/device test.

## Automated checks

- [x] JavaScript module syntax (`node --check`).
- [x] XP curve key points and cumulative Level 20 total.
- [x] Conversion rates for normal death, mimic, and victory.
- [x] Required data registries exist (4 characters, 8 enemies, 3 bosses, 4 Spirit, Relic pool, Pact pool).
- [x] Character-exclusive Sigil node definitions are distinct.
- [x] All eight character Sigil-node effects apply to their live run/player state.
- [x] Deep Lungs updates the live `maxStamina` field and restores the matching amount.
- [x] All relative JavaScript module imports resolve to packaged files.
- [x] Blood Price respects its minimum maximum-HP floor and records reversible loss.
- [x] Static entrypoint and relative module/CSS paths exist.
- [ ] Full gameplay DOM integration in a real browser.
- [ ] Automated visual regression screenshots.

## Functional playtest

- [ ] Fresh save starts at Title and local save persists after reload.
- [ ] Start without Pact; start with one/two Pact; refuse all optional Pacts.
- [ ] Keyboard movement, diagonal normalization, remapping and conflict rejection.
- [ ] Touch joystick, touch dodge, skill buttons and held interaction.
- [ ] Gamepad axes, dodge, 1–4 skills, interact and pause.
- [ ] Auto-fire prioritizes boss/Archer/Hexcaller/elite appropriately.
- [ ] Dagger only attacks in contact range and applies Bleed.
- [ ] Dodge consumes stamina, cooldown, i-frame and directional movement.
- [ ] Perfect Dodge triggers only when a live enemy attack/projectile intersects during timing window; max one per dodge.
- [ ] Riposte counter selects attacker or nearby enemy; normal dodge does not counter.
- [ ] Dash path/finisher damages each target at most once per dash.
- [ ] Each character skill kit and passive; skill 3 at Level 5 and skill 4 at Level 10.
- [ ] Spirit max three, max level ten, level-up cards and reroll.
- [ ] Each Spirit role, synergy and level-10 evolution.
- [ ] Every Relic effect; no character-exclusive Relic drop on another character.
- [ ] Every enemy AI: melee, charge, ranged, shield, support, explode, phase and slam.
- [ ] Boss phases/affixes; multiple boss schedule does not stack live bosses.
- [ ] Stage Rank and Spawn Director composition by stage.
- [ ] True Shrine compass/minimap, 60s lifetime, upgrade, Sigil nodes, bank and suspend.
- [ ] Mimic unlock after 10m, absent from compass/minimap, warning and cancel window.
- [ ] Summoning Mark: free and paid, one/two contract offers, visible prices, pity after two non-Epic contracts.
- [ ] Blood Price restoration, Fatigue, Hunted expiry, Tithe, Silence cleanup at next Shrine.
- [ ] Pact values match actual penalty and run Ember multiplier.
- [ ] Boss guaranteed Mark.
- [ ] Reaper, portal Escape and Final Bell/Slay.
- [ ] Death summary, cause, tips, Embers ledger and unlock progress.
- [ ] Save export/import, corrupted JSON rejection, suspend resume consumes suspend slot.

## Balance and accessibility

- [ ] Average level at minutes 5/10/15/20/30.
- [ ] Duelist damage sources and survivability; compare all four characters.
- [ ] Spirit pick rate, level 1/5/10 contribution and win rate.
- [ ] Death causes; unfair-hit review; telegraph durations at 30/60/120 FPS.
- [ ] Check screen shake off, reduced flashes, color assistance, text scale.
- [ ] Text contrast, no color-only state, focus order and keyboard navigation.
- [ ] Audio sliders and mute; browser AudioContext unlock; no runaway intervals.

## Performance and compatibility

- [ ] Test 25/50/100/150 active enemies.
- [ ] Test player/enemy projectile caps and particle cap.
- [ ] Check for projectile tunneling at ×4.
- [ ] Test Chrome, Edge and Firefox current stable versions.
- [ ] Test 1366×768, 1920×1080, 1024×768, 390×844.
- [ ] Test low-power laptop and mobile touch device.
- [ ] Test background/foreground tab transition and automatic pause.
- [ ] Test Vercel deployment on `/` and direct reload.

## Known verification limitation for this handoff

A browser navigation/screenshot smoke test was attempted in the build environment, but Chromium navigation was blocked by the environment's administrator policy. Therefore browser interaction, visual polish and performance are explicitly **not certified** by the automated checks. Run the manual checklist on your deployed Vercel URL.
