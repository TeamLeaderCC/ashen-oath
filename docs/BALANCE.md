# Balance Sheet — Starting Values

**Important:** these are initial tuning values, not empirically proven balance. Use telemetry/playtest to change them.

## Player baselines

| Character | HP | Stamina | Speed | Base damage | Attack interval |
|---|---:|---:|---:|---:|---:|
| Duelist | 80 | 120 | 205 | 10 | 0.46s |
| Warden | 125 | 105 | 172 | 13 | 0.72s |
| Hexer | 88 | 112 | 190 | 9 | 0.62s |
| Tinkerer | 98 | 105 | 184 | 8 | 0.52s |

Dodge: 25 stamina, 0.72s cooldown, 0.34s duration, 0.29s i-frame, 0.22s perfect window. Dodge speed 470 px/s. Duelist dagger checks melee contact radius +10 px; 12 damage at baseline (`0.9 × damage + 3`), 0.45s interval, adds Bleed.

## XP curve

| Transition | XP | Cumulative total |
|---|---:|---:|
| 1→2 | 100 | 100 |
| 2→3 | 125 | 225 |
| 3→4 | 150 | 375 |
| 4→5 | 200 | 575 |
| 5→6 | 225 | 800 |
| 9→10 | 350 | 1,975 |
| 14→15 | 500 | 4,125 |
| 19→20 | 650 | 7,025 |

## Enemy base stats

| Enemy | HP | Damage | Speed | XP | Behavior |
|---|---:|---:|---:|---:|---|
| Thrall | 24 | 7 | 68 | 4 | Melee |
| Bonehound | 20 | 11 | 110 | 6 | Charge |
| Archer Husk | 28 | 9 | 45 | 7 | Ranged |
| Shieldbearer | 72 | 13 | 43 | 12 | Front shield/bash |
| Hexcaller | 38 | 0 | 48 | 13 | Support buff |
| Bloat | 42 | 25 | 54 | 10 | Explode |
| Ashwraith | 48 | 15 | 86 | 15 | Phase |
| Gravebrute | 245 | 30 | 39 | 58 | Slam |

Rank multipliers: Rank 1 ×1, Rank 2 ×1.45 HP, Rank 3 ×2.35 HP; rank damage multipliers 1, 1.15, 1.4 respectively. Enemy HP stage scale +12% per Stage; enemy damage +8% per Stage; movement speed increases with a cap.

## Boss base HP

| Boss | Base HP | Damage | Special patterns |
|---|---:|---:|---|
| Gravewarden | 980 | 23 | Cleave, radial shockwave, summon Thralls |
| Bone Matriarch | 1,450 | 27 | Bone volley, hazard zone, Bonehound brood |
| Reaper | 5,200 | 48 | Harvest, radial projectile tide, hazard zones |

Boss affixes: Swift (speed/attack tempo), Cursed (hazard on attack), Armored (more HP and damage reduction), Bloodbound (regeneration).

## Economy

- AP +1 on each level-up; boss kill awards +3 AP and +2 Sigil.
- Elite kill has 35% chance for +1 Sigil.
- Normal death converts unused AP+Sigil at 50%; mimic at 100%; Escape/Slay at 150%.
- True Shrine banking immediately secures unused AP+Sigil as run Embers.
- Survival floor: one Embers per completed minute.
- Pacts: additive bonus to unbanked run Embers only: 15–22% each; max two.

## Values requiring playtest

1. Perfect dodge window and enemy telegraph readability at different frame rates.
2. Duelist dagger DPS vs revolver safety and Dash burst.
3. Ifrit/Boreas/Raijin/Gaia relative contribution at level 1/5/10.
4. Average level at 5/10/15/20/30 minutes; prior target 18–22 at 30 minutes is not validated.
5. Enemy cap 150, projectile caps, and visual clarity with 50+ active enemies.
6. Mimic fairness, mark contract opportunity cost, and pity frequency.
7. Whether Run Embers/survival floor/Pact multipliers make banking meaningful.
8. Character win-rate and build diversity; avoid one dominant Spirit or skill.
