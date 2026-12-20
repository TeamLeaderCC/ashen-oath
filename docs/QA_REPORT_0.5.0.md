# QA Report — ASHEN OATH 0.5.0 Premium Visual Update

**Build:** 0.5.0  
**Status:** Browser release candidate / expanded playtest  
**Runtime:** Static HTML5 Canvas + ES modules; standalone HTML build is self-contained.

## Automated verification

- `npm run check`: passed.
- `npm test`: **38/38 passed**.
- `npm run build:standalone`: passed; standalone HTML embeds CSS, JS modules, favicon, arena image, actor atlas and Duelist walk sheet.

## Chromium browser smoke tests

### Desktop (1440×960 viewport)

- Entry/title screen loaded and accepted run/pact selection.
- Run advanced beyond 12 seconds; enemies spawned with finite coordinates.
- Kills, XP, enemy updates and particle/projectile effects executed.
- Arena background, actor atlas (512×384), and Duelist walk sheet loaded.
- Canvas resolution 960×640 and stage ratio approximately 3:2.
- Desktop action dock displayed; Skill 1 click triggered its cooldown and Dodge click consumed stamina.
- WASD movement and return-to-idle animation passed.
- All four character skill kits were invoked in a controlled browser harness.
- No `pageerror` or Console error was observed in the smoke run.

### Mobile (390×844 viewport, emulated touch)

- Touch controls were visible.
- Desktop combat dock stayed hidden.
- Canvas remained 960×640 with a 3:2 display ratio.
- No horizontal overflow or browser page error was observed.

## Regression areas retained from 0.4.0

- Combat object-pool initialization and caps.
- Enemy spawn coordinate validity.
- Terminal-state guards after death/victory.
- Boss reference persistence and Reaper portal timeline.
- Save import normalization, suspend/resume references, and keybind conflict prevention.
- Enemy/projectile/orb/particle collection caps.

## Visual QA notes

- New 4×3 transparent actor atlas has 128×128 cells: four heroes + eight enemy archetypes.
- Duelist uses a separate 4×4 directional walk sheet.
- Enemy silhouettes retain class colors; draw pipeline adds grounding shadows, hit feedback and additive projectile/particle glows.
- Player HUD displays a class portrait; clickable desktop ability dock uses inline SVG symbols and live keybind/cooldown/lock states.
- Viewport was changed to 960×640 to align with the world and remove vertical crop.

## Known production limitations

This build is not certified bug-free or production-final. The smoke test is short and automated. Warden, Hexer and Tinkerer do not yet have full directional animation sets; enemies and bosses still use pose art with procedural movement feedback rather than complete walk/attack/hit/death frame sequences. Audio remains synthesized with Web Audio. Manual playtesting, balance validation, physical-device testing, and cross-browser testing remain necessary.
