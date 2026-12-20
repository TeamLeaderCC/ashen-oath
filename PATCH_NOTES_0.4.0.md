# ASHEN OATH 0.4.0 — Release Candidate Patch Notes

## Gameplay/runtime
- Arena world disesuaikan ke 960×640 dengan viewport 960×600 dan camera crop 20 px vertikal; karakter dapat bergerak di seluruh courtyard tanpa camera scroll.
- Simulation tick berhenti segera ketika run memasuki death/victory; hit terlambat tidak dapat menurunkan HP setelah run selesai.
- Boss lama tidak dapat menghapus referensi boss aktif saat mati. Boss IDs dibuat deterministik dari run seed dan waktu run.
- Suspend restore memvalidasi tipe enemy/boss, posisi, HP, damage, kecepatan, mode AI, status, projectile, VFX, orb, zone, Shrine, Mark dan Chest.
- Save import memperbarui keybind, audio, accessibility, dan UI pada sesi aktif; file lebih dari 256 KB ditolak.
- Enemy aktif dibatasi 150 dan XP orb 450; kedatangan boss mengganti mob biasa terjauh bila arena penuh.
- Meta upgrade dibatasi pada Rank 50; upgrade ID tidak dikenal dan pembelian tanpa dana tidak memutasi save.

## Art/UX
- Duelist kini menggunakan 4×4 walk sheet: empat arah, masing-masing empat frame.
- Ukuran sprite karakter/musuh dan boss bar ditingkatkan.
- Enemy hit flash, health bar untuk enemy terluka/elite, muzzle flash, dagger slash, stage color grade dan torch bloom ditambahkan.
- Kamera arena tetap membuat keseluruhan environment gothic terbaca di layar.
- Rasio mobile dipertahankan 16:10; HUD kecil dioptimalkan.

## QA
- 36 automated regression tests passed.
- JavaScript syntax/module checks passed.
- Chromium standalone runtime: enemy spawn, finite coordinates, auto-fire, player movement, all active skills across four characters; no uncaught page errors or Console errors.
- Accelerated 35-minute simulation reached Stage VI / Rank 3 / Reaper / Escape portal with finite enemy coordinates and within configured enemy/projectile/particle limits.
- 390×844 touch viewport: controls visible, sprite asset loaded, no horizontal overflow.

## Known limits
This is a browser release candidate, not a production release. Three characters and enemy archetypes still use pose/procedural animation, boss/Spirit final sprite sets are pending, audio remains synthesized placeholder, and human balance/device/cross-browser playtests remain open.
