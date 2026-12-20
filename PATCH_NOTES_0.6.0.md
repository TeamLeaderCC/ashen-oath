# ASHEN OATH 0.6.0 — Ascended Edition

## Visual presentation

- Layar judul kini memakai artwork sinematik penuh, bukan panel modal dengan dua kartu fitur generik.
- Logo, tagline, identitas hunter, ringkasan Embers/roster/best run, dan tombol utama memiliki urutan visual yang jelas.
- Halaman judul desktop menampilkan visual penuh lebar; mobile menggunakan komposisi portrait dengan tombol besar dan safe-area support.
- The Refuge menggunakan empat kartu hunter bergambar dengan portrait atlas yang berbeda, label passive, statistik, status unlock, serta aksi Select/Unlock.
- Combat Kit berubah menjadi Combat Arsenal dengan emblem SVG, keybind, status cooldown/level lock, dan catatan auto-fire.
- Topbar aplikasi disembunyikan saat title screen aktif agar tidak ada UI lama yang terlihat di balik splash.

## Runtime and interaction

- Semua tindakan pada menu utama tetap memakai callback UI yang ada; tidak ada tombol dekoratif tanpa aksi.
- The Refuge tetap memakai event delegation yang sama untuk select/unlock karakter serta purchase meta-upgrade.
- Title mode dilepas saat modal selain judul dibuka dan saat modal ditutup.
- Standalone build menyertakan `title-cinematic.webp` melalui data URL, sehingga tidak meminta file eksternal.

## QA

- `npm test`: 43/43 lulus.
- `npm run check`: seluruh modul JavaScript lulus pemeriksaan sintaks.
- Chromium desktop 1440×900: title screen, Refuge (4 kartu), start → Pact selection → playing, spawn musuh, timer dan kill diuji.
- Chromium mobile 390×844: alur yang sama diuji; tidak ada horizontal overflow.
- Tidak ada pageerror atau console error pada smoke test tersebut.

## Known limitations

Ini adalah browser release candidate. Animasi full-direction untuk semua hunter/musuh/boss, VFX Spirit final, soundtrack dan SFX produksi, playtest manusia, serta balance lintas build masih memerlukan pekerjaan lanjutan.
