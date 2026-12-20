# ASHEN OATH — Prototype 0.3.0

**Action Horde Roguelite · Dark Fantasy · Top-down 2D · HTML5 Canvas**

ASHEN OATH menggabungkan survival melawan horde, precision dodge combat, Spirit build, Relic, dan keputusan berisiko melalui Shrine serta Summoning Marks. Paket ini adalah prototype playable untuk pengujian desain dan teknis, bukan release final.

## Jalankan secara lokal

Game menggunakan ES modules, jadi jalankan melalui static web server (jangan membuka `index.html` dengan `file://`).

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000`.

Alternatif: gunakan extension Live Server atau `npx serve .`.

## Deploy ke Vercel

Repository sudah disiapkan sebagai static site:

1. Push seluruh isi folder ini ke root repository GitHub.
2. Import repository melalui Vercel.
3. Framework Preset: **Other**.
4. Root Directory: `.`.
5. Build Command: kosong / tidak digunakan.
6. Output Directory: `.`.
7. Deploy. `index.html` berada di root agar URL utama tidak 404.

`vercel.json` tidak memerlukan rewrite khusus. Jangan mengubah Root Directory ke folder `js` atau `docs`.

## Kontrol default

| Input | Aksi |
|---|---|
| WASD / panah | Bergerak |
| Q | Dodge |
| E (tahan 1,5 detik) | Shrine; tekan singkat untuk Mark/Portal |
| 1–4 | Skill aktif |
| P / Esc | Pause |
| Gamepad | Left stick, A dodge, B/Y/X/LB skill 1–4, RB interaksi, Menu pause |
| Touch | Virtual joystick + tombol Dodge, Use, dan skill |

Kontrol keyboard dapat di-remap di Pengaturan. Tombol yang dipakai harus unik dan satu karakter alfanumerik.

## Isi gameplay saat ini

- Empat karakter dengan statistik, pasif, dan kit skill berbeda: Duelist, Warden, Hexer, Tinkerer.
- Auto-fire dengan target priority, dagger jarak dekat, dodge berbasis stamina/i-frame, telegraph, perfect dodge, dan Riposte.
- Delapan jenis musuh dengan perilaku berbeda; boss Gravewarden, Bone Matriarch, dan Reaper dengan beberapa pola serangan.
- Empat Spirit (Ifrit, Boreas, Raijin, Gaia), level hingga 10, maksimal tiga Spirit, sinergi, dan evolusi.
- Relic hingga tiga slot, Summoning Marks, harga iblis, pity protection, Shrine asli/mimic, AP/Sigil, Pact opsional, Embers, Hub, dan unlock karakter.
- Run 30 menit; stage lima menit; boss berkala; Reaper, Escape, atau Slay.
- Local save, export/import, serta suspend/resume pada Shrine.
- Audio synth lokal berbasis Web Audio, accessibility settings, gamepad, dan touch controls.

## Status produksi dan batasan

- Visual saat ini procedural canvas art dan efek geometris; **belum merupakan sprite sheet pixel-art final**.
- Audio saat ini disintesis oleh Web Audio; **belum merupakan soundtrack atau rekaman SFX produksi**.
- Nilai balance adalah tuning awal. Target level, durasi, DPS, dan fairness harus dikalibrasi lewat playtest.
- Local save tersimpan di browser/perangkat yang sama. Export JSON perlu dipakai untuk backup; belum ada cloud sync.
- Browser end-to-end dan performance profiling di perangkat nyata tetap wajib dilakukan sebelum rilis.

## Struktur proyek

Lihat [`docs/GDD.md`](docs/GDD.md), [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md), [`docs/TECHNICAL.md`](docs/TECHNICAL.md), [`docs/BALANCE.md`](docs/BALANCE.md), dan [`docs/QA_CHECKLIST.md`](docs/QA_CHECKLIST.md).

## Tes

```bash
npm test
```

Tidak ada dependency runtime eksternal atau proses build.
