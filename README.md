# ASHEN OATH — Oathbound Edition 0.7.0

**Gothic action horde roguelite · Top-down 2D · HTML5 Canvas**

ASHEN OATH menggabungkan survival horde, precision-dodge combat, empat hunter dengan kit berbeda, Spirit build, Relic, Shrine berisiko, Summoning Marks, dan keputusan Escape/Slay. Versi 0.7.0 menaikkan presentasi visual menjadi lebih sinematik: title screen penuh artwork, hunter roster bergambar, combat loadout berikon, dan UI yang konsisten di desktop maupun mobile.

> 0.7.0 adalah **browser release candidate untuk playtest**, bukan klaim bahwa game sudah final atau setara produksi AAA. Lihat QA report untuk cakupan pengujian dan batasan yang masih diketahui.

## Cara menjalankan

Versi modular memakai ES modules. Jalankan dari static web server, bukan `file://`:

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000`.

Tidak ada dependency runtime eksternal. `npm test` dan `npm run check` membutuhkan Node.js; `npm run build:standalone` membutuhkan Python 3.

## Deploy ke Vercel

1. Upload seluruh isi folder project ke root repository GitHub (bukan folder induknya).
2. Pastikan `index.html`, `package.json`, `vercel.json`, `css/`, `js/`, `data/`, dan `assets/` berada di root project.
3. Import repository ke Vercel, Framework Preset **Other**, Root Directory `.`, Build Command kosong, Output Directory `.`.
4. Deploy dan lakukan hard refresh (`Ctrl + Shift + R`).

### Deploy paling mudah lewat browser

Pakai `dist/ASHEN-OATH-0.7.0-standalone.html`. File ini menanamkan HTML, CSS, JavaScript, favicon, arena, atlas karakter, dan title artwork ke satu file.

1. Download standalone HTML.
2. Ubah namanya menjadi `index.html`.
3. Buka root repository GitHub → **Add file → Upload files**.
4. Upload `index.html` baru untuk menggantikan entrypoint lama, lalu commit ke `main`.
5. Tunggu Vercel berstatus **Ready**, kemudian hard refresh website.

File standalone sekitar 2.6 MB. Untuk pengembangan source code selanjutnya, gunakan full project ZIP dan pertahankan struktur modular.

## Kontrol default

| Input | Aksi |
|---|---|
| WASD / panah | Bergerak |
| Q | Dodge |
| E (tahan 1,5 detik) | Aktivasi Shrine; interaksi singkat untuk Mark/Portal |
| 1–4 | Skill aktif |
| P / Esc | Pause |
| Gamepad | Left stick, A dodge, B/X/Y/LB skill 1–4, RB interaksi, Menu pause |
| Touch | Virtual joystick + tombol Dodge, Use, dan skill |

Keyboard bindings dapat di-remap melalui Pengaturan. Remapping membatasi satu tombol unik untuk setiap aksi.

## Fitur gameplay

- Duelist, Warden, Hexer, dan Tinkerer dengan statistik, pasif, dan kit berbeda.
- Auto-target/auto-fire, dagger, stamina, i-frame, Perfect Dodge, Riposte, Dash Strike, dan skill aktif.
- Delapan arketipe musuh, telegraph, rank/elite, boss Gravewarden/Bone Matriarch, dan Reaper.
- Ifrit, Boreas, Raijin, dan Gaia; maksimal tiga Spirit, level 1–10, sinergi dan evolusi.
- Relic, Summoning Marks, harga iblis, pity protection, Shrine asli/mimic, AP/Sigil, Pact, Embers, Hub, dan unlock karakter.
- Run 30 menit, enam stage, boss berkala, portal Escape, atau Slay.
- Local save, export/import, suspend/resume di Shrine, gamepad, touch, remapping, dan opsi aksesibilitas.

## Pembaruan visual 0.7.0

- Mengganti layar judul berbasis panel/modal menjadi halaman sinematik penuh dengan artwork gothic, logo editorial besar, identitas hunter, ringkasan progres, dan CTA utama.
- Menambahkan full-screen title layout yang responsif; tidak lagi menampilkan panel aplikasi lama di balik menu utama.
- Merombak The Refuge menjadi roster empat kartu hunter dengan portrait atlas yang berbeda, status unlock/selected, statistik ringkas, dan tombol tindakan.
- Mengubah Combat Kit menjadi Combat Arsenal dengan emblem SVG, keybind yang dapat berubah mengikuti remapping, status cooldown/lock, dan catatan auto-fire.
- Menata ulang hierarchy, spacing, border, warna brass/obsidian, label, dan state tombol agar konsisten dengan dunia gothic.
- Memperbaiki viewport mobile untuk title, roster, combat controls, dan sidebar; smoke test 390×844 tidak menunjukkan horizontal overflow.

## Batasan yang diketahui

- Keempat hunter kini memiliki atlas gerak 4×4; Duelist memakai directional sheet, Warden memakai sheet directional hasil generasi, sedangkan Hexer/Tinkerer memakai pose variants prosedural. Mereka belum mempunyai seluruh frame serangan, hit, dodge, cast dan death yang digambar manual.
- Delapan arketipe musuh dan tiga boss kini memiliki atlas gerak empat fase; animasi serangan/death unik frame-by-frame untuk setiap kelas masih memerlukan art pass khusus.
- Spirit sudah memiliki glyph atlas dan orbit VFX, tetapi evolusi/serangan khas per level masih perlu VFX produksi lebih lanjut.
- Audio memiliki soundtrack/SFX prosedural Web Audio; belum ada rekaman, mixing dan mastering studio.
- Belum ada cloud sync, multiplayer, campaign multi-area, Steam build, atau backend akun.
- Playtest manusia, balance build, perangkat fisik/gamepad, dan pengujian browser lintas perangkat tetap diperlukan sebelum production release.

## Struktur proyek

- `index.html`: entrypoint modular.
- `css/`: styling core dan visual overhaul.
- `data/`: registri karakter, musuh, boss, Spirit, Relic, ekonomi, dan konfigurasi.
- `js/`: game loop, combat, UI, audio, persistence, utility.
- `assets/sprites/`: arena, cinematic title art, actor atlas, empat hero motion sheet, enemy/boss motion atlas, Spirit VFX atlas, favicon.
- `docs/`: GDD, balance, technical, art/audio, roadmap, QA.
- `tests/`: automated regression tests.
- `dist/`: standalone browser build.

## Verifikasi

```bash
npm run check
npm test
npm run build:standalone
```

QA report: `docs/QA_REPORT_0.7.0.md`. Pengujian otomatis dan Chromium smoke test tidak menggantikan playtest manusia, perangkat fisik, atau sertifikasi lintas browser.


## 0.7.0 — Oathbound Edition

- Directional 4×4 hero motion atlases for all four hunters (Duelist source animation; Warden generated directional sheet; Hexer/Tinkerer derived procedural pose variants).
- Four-phase enemy motion atlas for eight archetypes and dedicated three-row boss motion atlas.
- Spirit VFX atlas and code-driven orbit/element effects.
- Original procedural Web Audio soundtrack with stage/Reaper stems and expanded ability-specific SFX.
- Browser standalone build embeds every atlas and the title/arena artwork.

The derived motion variants are procedural sprite treatments, not hand-drawn frame-by-frame animation. Audio is synthesised in-browser and is not a recorded soundtrack.

## Release files
- Modular source: `index.html` plus `assets/`, `css/`, `data/`, `js/`.
- Browser-only one-file deployment: `dist/ASHEN-OATH-0.7.0-standalone.html`.
- Browser upload steps: `ASHEN-OATH-0.7.0-BROWSER-UPLOAD.md`.
- QA report: `docs/QA_REPORT_0.7.0.md`.
- Animation/audio pipeline notes: `docs/ANIMATION_AUDIO_PIPELINE.md`.
- Build metadata: `BUILD_INFO.json`.
