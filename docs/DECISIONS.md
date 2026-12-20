# Design Decisions & Assumptions

| Decision | Current implementation | Why / caveat |
|---|---|---|
| Genre | Action Horde Roguelite + Precision Combat | Horde accessibility with active dodge mastery |
| Camera | Top-down 2D | Avoid first-person nausea/speclimits; readable mobile-friendly view |
| Run length | 30 minutes | Full run pacing target; use ×4 for QA |
| Stage | Six five-minute stages | Stage is distinct from enemy Rank |
| Enemy Rank | Rank 1–3; boss Rank 4 | Rank 3 is elite |
| Boss timing | 5/10/15/20/25 min | Live boss is strengthened rather than duplicated |
| Reaper | Appears at minute 30; portal after 60s; lethal bell after 150s | Escape is valid completion; Slay is bonus challenge |
| Shrine | Random 150–255s, 60s lifetime, 1.5s hold | Time pauses while modal is open |
| Mimic | Unlock after ever reaching minute 10; hidden from map/compass; warning at 0.65s | Learnable threat, requires playtest for fairness |
| Summoning Mark | 15% free Mark; paid Mark after boss; pity after two bad deals | No real-money wagering; reward/price information must remain transparent |
| Spirit | Four types, max three slots, level 10 | Build choices without an enormous skill roster |
| Relic | Max three, run-only; Riposte Duelist-exclusive | Distinct from Spirit; loot filters class relics |
| AP/Sigil | Separate run currencies and character-specific Sigil nodes | Their roles are differentiated, but may be simplified after playtest |
| Embers | Meta currency; banked run value plus conversion | Long-term unlocks without daily FOMO |
| Input | Keyboard, touch, gamepad | Mobile support has implementation scaffolding but not device certification |
| Tech | HTML5 Canvas static site | Easy local/Vercel iteration; no build dependencies |
| Visuals | Procedural geometry placeholder | Final pixel art must be produced/licensed later |
| Audio | Web Audio synthesis placeholder | Final soundtrack/SFX need authored assets and mix pass |
| Save | LocalStorage + JSON export/import + Shrine suspend | No cloud sync; backup is manual |

## Explicitly unverified assumptions

- A 30-minute run and current 150 enemy cap feel good on target hardware.
- Average player reaches useful build power early enough under current XP/spawn rates.
- Shrine Mimic warning is perceptible in combat without making it trivial.
- Current Pacts and Summoning Mark rewards produce interesting decisions rather than mandatory optimal choices.
- Spirit combinations stay diverse; no single synergy dominates.
- The generated audio is acceptable as temporary ambience, not final production quality.
