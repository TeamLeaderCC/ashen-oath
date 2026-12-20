# Game Design Document — ASHEN OATH

**Versi dokumen:** 0.5.0 · **Status:** release candidate / living document

## 1. High concept

ASHEN OATH adalah **Action Horde Roguelite dengan Precision Combat**. Pemain bertahan dari horde di arena top-down 2D, menyerang otomatis, menghindari serangan dengan timing aktif, membangun kombinasi elemental Spirit, dan memilih apakah mengambil risiko melalui kontrak iblis demi hadiah lebih besar.

**Pilar desain**

1. **Readable pressure:** horde menciptakan tekanan posisi, tetapi musuh penting memiliki telegraph yang dapat dibaca.
2. **Precision matters:** dodge menghabiskan stamina; perfect dodge hanya terjadi ketika serangan benar-benar masuk saat i-frame dan membuka counter/Riposte.
3. **Build expression:** maksimal tiga Spirit, Relic, stat cards, dan node Sigil mengubah gaya bermain.
4. **Voluntary risk:** harga Pact/Mark terlihat sebelum diterima; tidak ada streak login atau FOMO.
5. **Fair failure:** death recap menyebut penyebab dan satu saran yang bisa ditindaklanjuti.

## 2. Platform dan kamera

- Target prototype: desktop browser (Chrome/Edge/Firefox modern) melalui HTML5 Canvas.
- Layout responsif dan virtual joystick disediakan untuk touchscreen; automated 390×844 layout smoke pass, sedangkan physical-device touch test tetap terbuka.
- Gamepad mendukung movement, dodge, empat skill, interaksi, dan pause.
- Kamera top-down memakai satu arena courtyard tetap 960×640 dengan viewport 960×600 (crop 20 px pada sumbu Y); tidak ada camera scroll. Pemain tetap dapat bergerak di seluruh area arena.
- Arena memiliki batas fisik; minimap menampilkan pemain, Shrine asli, Mark, dan boss. Mimic tidak ditandai di minimap/kompas.

## 3. Core loop

1. Pilih karakter dan optional Pact.
2. Bertahan, bergerak, auto-fire, gunakan dagger/skill, dan ambil XP orb.
3. Naik level: pilih satu dari tiga kartu; Spirit baru/upgrade atau stat.
4. Hadapi kombinasi ancaman dan boss setiap lima menit.
5. Temukan Shrine untuk belanja AP, node Sigil, menambah Pact, bank progres, atau suspend.
6. Summoning Mark menawarkan harga yang terlihat dengan hadiah Relic yang diungkap setelah menerima.
7. Mati, Escape, atau Slay; dapat Embers dan death/run summary.
8. Gunakan Embers di Hub untuk unlock karakter dan upgrade ringan; mulai run baru dengan seed berbeda.

## 4. Combat

### Serangan pemain

- **Auto-fire:** revolver menembak otomatis; pemilihan target memberi bobot ancaman pada boss, Archer, Hexcaller, elite, jarak, dan kondisi target.
- **Dagger:** menusuk musuh dalam jarak kontak (radius badan + 10 px); damage cepat dan menerapkan Bleed. Ini senjata berisiko/close-range.
- **Skill 1–4:** cooldown per karakter. Skill 3 terbuka pada Level 5; Skill 4 pada Level 10.
- **Dash Strike Duelist:** dash dengan collision jalur dan finisher lingkaran; satu musuh dihitung maksimal sekali per dash.

### Dodge dan stamina

- Dodge default Q, biaya 25 stamina (Fatigue mengalikan 1,5), cooldown 0,72 detik.
- Durasi gerak 0,34 detik; i-frame 0,29 detik; jendela perfect 0,22 detik awal dodge.
- Perfect Dodge dicatat hanya ketika hit melee/proyektil benar-benar bertemu i-frame dalam jendela timing.
- Perfect Dodge memulihkan stamina dan mempercepat Skill 1. Duelist atau pemilik Relic Riposte membalas penyerang/target terdekat, memberi Bleed dan stun singkat.
- Normal dodge tetap menghindari serangan, tetapi tidak menghasilkan Riposte.

### Status effect

- Bleed: tick 3 damage setiap 0,65 detik selama hingga empat detik; stack maksimal tiga. Aplikasi baru mempertahankan timer tick yang sedang berjalan.
- Burn: tick 8 damage setiap 0,5 detik selama tiga detik.
- Frost: Boreas memberi slow dan Frost Stack; freeze hanya pada musuh biasa. Boss/Reaper kebal freeze.
- Curse: target menerima +15% damage sementara.
- Knockback, stun, blind, slow, guard, shield, dan hazard zone dipakai oleh skill/musuh.
- Resistance damage per elemen tersimpan dalam data musuh.

## 5. Karakter

| Karakter | Identitas | Kit skill |
|---|---|---|
| Duelist | 80 HP, lincah, rapuh; auto revolver + dagger; Riposte | Dash Strike, Quickdraw, Smoke Bomb, Dead Man's Hand |
| Warden | 125 HP, lambat, damage masuk lebih rendah | Bastion Charge, Aegis Pulse, Iron Quake, Last Stand |
| Hexer | Curse damage/status dan mobilitas | Umbral Step, Soul Lance, Grave Hex, Soul Harvest |
| Tinkerer | Deployable dan sustain | Clockwork Turret, Scrap Bomb, Repair Drone, Overclock |

Warden mengurangi damage masuk. Hexer memberi tekanan tambahan pada musuh yang dikutuk. Tinkerer memiliki turret dan upgrade turret. Masing-masing memiliki dua node Sigil eksklusif.

## 6. Spirit dan build

- Maksimal tiga Spirit berbeda per run; setiap Spirit memiliki level 1–10.
- Level-up Spirit yang sudah dimiliki meningkatkan levelnya; Spirit baru hanya muncul jika masih ada slot.
- Pool juga memuat stat card: Vitality, Arsenal, Quick Hands, Deep Lungs, Ashen Step, Deadeye, Focused Mind.

| Spirit | Peran | Mekanik |
|---|---|---|
| Ifrit | Area / Burn | Fan proyektil api ke musuh terdekat; level 10 menjadi fan lima bolt dan memperkuat damage fire pada target yang terbakar |
| Boreas | Control | Kolom es mengikuti sumbu X pemain; slow, Frost Stack, freeze musuh biasa; level 10 hampir selebar world |
| Raijin | Burst | Petir target acak dengan chain; level meningkatkan damage/jump |
| Gaia | Defense | Batu orbit mendorong musuh, memblokir projectile dan membangun shield; level 10 memberi batu kelima |

### Sinergi

- Ifrit + Boreas: fire pada target frozen memberi burst tambahan.
- Ifrit + Raijin: lightning pada target burn mendapat bonus.
- Boreas + Gaia: bonus damage pada target frozen.
- Raijin + Gaia: chain lightning mendapat tambahan lompatan/range.

Sinergi ini adalah tuning awal; perlu diuji agar kombinasi tidak mendominasi.

## 7. Relic

- Batas tiga Relic; item yang memenuhi slot menawarkan penggantian atau dapat ditolak.
- Relic adalah modifier build, bukan Spirit.
- Riposte bersifat eksklusif Duelist.
- Emberglass, Frostbite, Stormcoil, Heart of Gaia, Blood Vial, Ashen Compass, Two-Faced Coin, Iron Vow, dan Hunter's Mark mengubah damage/status/pertahanan/objective.
- Loot pool mengecualikan Relic karakter yang bukan milik karakter aktif.

## 8. Shrine, Mark, dan Pact

### True Shrine

- Spawn acak setiap 150–255 detik.
- Bertahan 60 detik (Ashen Compass +15 detik); hilang ketika Shrine asli berikutnya muncul.
- Ditampilkan di minimap/kompas; interaksi ditahan 1,5 detik.
- Menyediakan AP upgrades, dua node Sigil eksklusif karakter, bank AP+Sigil menjadi Embers run yang aman, optional Pact, dan suspend/resume.

### Mimic Shrine

- Baru aktif setelah akun pernah mencapai menit ke-10.
- Maksimal satu mimic per jendela Shrine; peluang kemunculan 62% setelah unlock.
- Tidak muncul di minimap/kompas; tampilan dan api sedikit berbeda.
- Saat hold 0,65 detik, ada tanda bahaya yang memberi kesempatan membatalkan. Hold 1,5 detik penuh memicu kematian mimic dan konversi 100% AP/Sigil yang belum dipakai.
- Ini menciptakan ambiguitas yang dapat dipelajari; tetap harus diuji apakah terasa adil, bukan arbitrer.

### Summoning Marks

- Boss drop Mark berbayar yang dijamin.
- Mark gratis memiliki probabilitas 15% saat spawn Shrine; hadiah kecil dan peluang Common Relic.
- Mark berbayar memberi 1 atau 2 opsi harga; harga terlihat, hadiah dipratinjau sebagai Rare–Legendary.
- Pity: setelah dua kontrak tanpa Epic/Legendary, kontrak berikutnya berusaha menjamin Epic+.
- Paid Mark memberi Relic dan bonus Embers run. Kontrak tidak menerima uang dunia nyata.

### Harga iblis

- Blood Price: max HP -30% sampai true Shrine berikutnya.
- Fatigue: biaya stamina dodge +50% sampai true Shrine.
- Hunted: elite Rank 3 memburu selama 60 detik.
- Tithe: -3 AP jika cukup; jika tidak, XP level saat ini -20%.
- Silence: satu skill aktif terkunci sampai Shrine.

### Pacts

Maksimal dua Pact; opsional sebelum run dan dapat ditambah di Shrine jika slot tersedia.

| Pact | Konsekuensi | Bonus Embers run |
|---|---|---:|
| Blood Tide | Musuh memberi +20% damage | +22% |
| Swift Hunt | Musuh +15% speed | +18% |
| Endless Hunt | Spawn lebih cepat | +20% |
| Hollow Breath | Cooldown skill +20% | +18% |
| No Respite | Blood Vial tidak menyembuhkan | +15% |

Multiplier bersifat aditif, hanya berlaku pada run Embers yang belum diamankan. Harga/efek ditampilkan sebelum accept.

## 9. Progression dan ekonomi

| Resource | Source | Purpose | Saat run berakhir |
|---|---|---|---|
| XP | Musuh / orbs | Level up, reset tiap run | Hilang |
| AP | Setiap level, boss, beberapa reward | Shrine stat upgrades | Sisa dikonversi |
| Sigil | Elite/boss | Node karakter di Shrine | Sisa dikonversi |
| Relic | Mark/chest | Build modifier, run-only | Hilang |
| Embers | Run reward, survival floor, conversion | Permanent unlock/Hub | Permanen |

Conversion AP+Sigil: kematian biasa 50%, mimic 100%, Escape/Slay 150%. AP/Sigil yang di-bank di true Shrine menjadi Embers aman dan tidak dikalikan lagi. Survival floor memberi sekurangnya satu Embers tiap menit bertahan. Run Embers yang belum dibank menerima bonus Pact.

### XP curve

`XP_to_next(L) = 100 + 25 × (L−1) + 25 × floor((L+1)/5)`.

Total menuju Level 20 adalah 7.025 XP. Angka ini sesuai kurva revisi; target level pada menit tertentu tetap hipotesis sampai diuji.

## 10. Run dan spawn pacing

- Total run 30 menit, Stage I–VI berganti tiap lima menit.
- Rank musuh naik seiring Stage; Rank 3 adalah elite.
- Shrine setiap 2:30–4:15 secara acak.
- Boss pada 5, 10, 15, 20, 25 menit. Gravewarden berulang, Bone Matriarch pada menit 15; boss aktif yang belum mati diperkuat alih-alih menumpuk boss lain.
- Menit 30: Reaper. Portal Escape muncul setelah 60 detik; Final Bell mematikan pemain setelah total 150 detik jika belum Escape/Slay.
- Escape memberi conversion standar menang; Slay menambahkan bonus Embers. Reaper adalah boss kill check, bukan wajib untuk menyelesaikan run.

## 11. Enemies dan boss

Musuh: Thrall (melee horde), Bonehound (charge), Archer Husk (ranged), Shieldbearer (front shield/bash), Hexcaller (support buff), Bloat (suicide explosion), Ashwraith (phase), Gravebrute (heavy slam).

Boss: Gravewarden (cleave, shockwave, summon), Bone Matriarch (volley, zone, brood), Reaper (harvest, projectile tide, zones). Boss mempunyai 2–3 pola dasar dan 1–2 affix (Swift, Cursed, Armored, Bloodbound) untuk variasi.

## 12. UX, fairness, accessibility

- HUD: HP, stamina, XP, stage/rank, kill, Spirit/Relic slots, AP, timer, compass, boss bar, skill cooldown.
- Death recap: durasi, level, kill, damage dealt/taken, perfect dodge, boss count, seed, build, penyebab mati, tips, Embers ledger, unlock progress.
- Pause saat tab kehilangan fokus.
- Settings: master/music/SFX, screen shake, reduced flashes, text scale, color assistance, key remapping.
- Hindari login streak, limited-time FOMO, atau notifikasi yang menghukum absen.

## 13. Non-goals prototype

Tidak ada multiplayer, monetisasi, cloud save, Steam integration, campaign multi-area, voice acting, atau final sprite/audio asset. Fitur ini tidak boleh diam-diam diasumsikan selesai hanya karena masuk roadmap.
