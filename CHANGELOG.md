# Changelog

## 0.3.0

- Reorganized the prototype into separate data, core, UI, audio and persistence modules.
- Implemented distinct playable kits/passives for Duelist, Warden, Hexer and Tinkerer.
- Added unique character Sigil node pairs.
- Added enemy attack telegraphs/AI patterns, boss patterns/affixes and Reaper Escape/Slay flow.
- Added Spirit synergies/evolutions, relic effects, true Shrine/mimic, Summoning Marks, pity protection, Pact economy and Embers conversion.
- Added local save export/import, Shrine suspend/resume, keyboard remapping, touch/gamepad controls and accessibility settings.
- Added responsive static-site/Vercel project structure and design/technical/QA documentation.
- Corrected one-target-per-dash hit tracking, Pact damage stacking, Hunted timer restoration, Blood Price restoration, seed replay Pact retention, Boreas lane visualization and class-specific Relic loot.
- Added generated Web Audio ambience with Stage/Reaper intensity changes.
- Fixed the game-data module path so the browser can load the game module from the root static site.
- Fixed Deep Lungs so it upgrades the actual stamina fields used by gameplay.
- Expanded automated checks to exercise character Sigil-node effects, Blood Price bounds and relative module resolution.
