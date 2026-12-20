# Implementation Status — Prototype 0.3.0

Dokumen ini membedakan fitur yang sudah dihubungkan ke gameplay dari target produksi yang masih membutuhkan aset, playtest, atau integrasi lanjutan. "Implemented" tidak otomatis berarti sudah dinyatakan balance atau lolos QA perangkat nyata.

## Implemented in this package

| Area | Implementasi | Verifikasi yang tersedia |
|---|---|---|
| Entry/deployment | Root `index.html`, relative modules, Vercel static config | HTTP smoke test untuk `/`, HTML, CSS, JS, data dan config mengembalikan 200 |
| Combat | Auto-fire priority, dagger contact attack, dodge stamina/i-frame, perfect dodge timing, Riposte, Dash Strike once-per-target, cooldown | Syntax/import checks dan playtest manual masih diperlukan |
| Characters | Duelist, Warden, Hexer, Tinkerer dengan stats, passive, skill kit | Data registry dan class Sigil effects dites otomatis |
| Enemies | 8 tipe dengan melee/charge/ranged/shield/support/explode/phase/slam patterns dan telegraph | Data test; perlu verifikasi perilaku visual in-browser |
| Bosses | Gravewarden, Bone Matriarch, Reaper; fase/serangan, affixes; Escape/Slay | Data/timeline test; perlu playtest boss |
| Spirit/build | Ifrit, Boreas, Raijin, Gaia; tiga slot, level 10, evolutions dan synergy | Data registry; balance kontribusi per level perlu playtest |
| Relics | Maksimum tiga, rarity, class-filter, effect hooks, replace flow | Registry dan filter perlu pemeriksaan manual pada semua drop path |
| Level progression | XP curve, AP per level, three-card selection, reroll, skill unlock at 5/10 | XP checkpoints dan cumulative total dites otomatis |
| Shrine | True Shrine timing/lifetime/hold, AP upgrades, Sigil nodes, banking, suspend/resume | Sigil-node effect dan conversion dites otomatis; interaksi perlu playtest |
| Mimic | Account unlock at 10 minutes, hidden compass/minimap, warning/cancel, 100% unspent AP/Sigil conversion | Formula diuji; fairness/warning readability perlu playtest |
| Summoning Marks | Free mark chance, guaranteed paid boss mark, visible curse prices, 1–2 offers, pity | Deterministic Silence price dan registry diuji; reward pacing perlu playtest |
| Pacts | Optional start/shrine pacts, max two, consequence and Ember multipliers | Data bounds diuji; perceived difficulty/reward needs playtest |
| Economy | XP, AP, Sigil, Relic, Embers, conversion, survival floor, banked Embers and Hub unlocks | Conversion rates tested; progression rate needs playtest |
| Save | LocalStorage, import/export JSON, one-slot Shrine suspend/resume, replay seed | Import/export and reload need manual browser test; no cloud sync |
| Input/accessibility | Keyboard, remapping, touch controls, gamepad, pause-on-blur, audio sliders, shake/flash/text/color settings | Implementation present; device/accessibility certification pending |
| Audio | Web Audio generated SFX and stage/Reaper ambience layers | Module syntax checked; browser audio unlock/quality needs device test |
| VFX/UI | Canvas-drawn world effects, HUD, boss bar, compass, minimap, menus and recap | HTML/static serving checked; visual regression/manual test pending |

## Intentionally not production-final

- **Art:** Canvas procedural shapes/effects are functional placeholders. There is no finished pixel-art sprite atlas, frame animation set, final environment tileset, or commissioned character/boss art.
- **Audio:** Web Audio synthesis provides temporary feedback and ambience. There is no authored/recorded soundtrack, final SFX library, voice acting, or mastering pass.
- **Balance:** Values are initial tuning targets. No representative cohort playtest, win-rate analysis, DPS telemetry review, or performance profile on low-end hardware has been completed.
- **Browser/device QA:** The package passed automated syntax/import/data tests and a static HTTP smoke test. A full browser interaction test was blocked in the build environment, so touch, gamepad, save flows, long runs, and rendering must still be checked on the target devices.
- **Online services:** No multiplayer, account system, cloud save, analytics, monetization, Steam build, campaign multi-area, or remote leaderboard.

## Acceptance gates before calling this an alpha release

1. Complete `QA_CHECKLIST.md` on current Chrome/Edge/Firefox and at least one low-power laptop.
2. Validate mobile touch on a real device, not only responsive emulation.
3. Run repeated seeded 10-minute and 30-minute playtests; record deaths, level curve, build picks, damage sources and Spirit usage.
4. Fix all P0/P1 defects and tune enemy telegraph/dodge timing at 30, 60 and 120 FPS.
5. Complete an art/audio vertical slice with properly licensed assets and asset attribution.
6. Validate save migration, corrupted import behavior, suspend/resume and Vercel production deployment.
