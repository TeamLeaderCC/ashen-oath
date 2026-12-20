import {
  CONFIG, CHARACTERS, ENEMIES, BOSSES, SPIRITS, RELICS, STAT_CARDS,
  DEMON_PRICES, PACT_DEFINITIONS, XP_TO_NEXT, conversion,
  PACT_BONUSES, SPIRIT_EVOLUTIONS, SIGIL_NODES
} from '../data/game-data.js';
import { clamp, dist, normalize, formatTime, segmentCircle, angleDiff } from './utils.js';
import { loadSave, saveGame, clearSuspend, exportSave, importSave } from './persistence.js';
import { AudioEngine } from './audio.js';

export class Game {
  constructor(ui) {
    this.ui = ui;
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.W = CONFIG.canvas.width;
    this.H = CONFIG.canvas.height;
    this.dpr = 1;

    // Object pools (initialized explicitly to prevent runtime crashes)
    this.particlePool = [];
    this.playerShotPool = [];
    this.enemyShotPool = [];

    this.save = loadSave();
    this.controls = { ...this.save.controls };
    this.audio = new AudioEngine(this.save.settings);

    this.mode = 'title';
    this.character = this.save.unlocked.includes(this.save.selected) ? this.save.selected : 'Duelist';
    this.keys = {};
    this.mouse = { x: this.W / 2, y: this.H / 2, worldX: 0, worldY: 0, active: false };
    this.touch = { x: 0, y: 0, active: false };
    this.padPrev = {};
    this.padInteract = false;
    this.touchInteract = false;

    this.last = performance.now();
    this.acc = 0;
    this.speed = 1;
    this.interactionProgress = 0;
    this.interactionTarget = null;
    this.activeShrine = null;
    this.activeMark = null;
    this.eHeld = false;
    this.log = [];
    this.shake = 0;
    this.hitstop = 0;
    this.pendingLevels = 0;
    this.nextRunSeed = null;
    this.pendingRunPacts = undefined;
    this.pendingRunCharacter = undefined;

    this.arenaCache = null;
    this.vignetteCache = null;
    this.buildVisualCaches();
    this.syncCanvasDPR();

    this.bindInputs();
    this.applyAccessibility();
    this.showTitle();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  buildVisualCaches() {
    const W = CONFIG.world.width;
    const H = CONFIG.world.height;
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const c = off.getContext('2d');

    // Layered dark gothic stone floor
    const baseGrad = c.createRadialGradient(W * 0.5, H * 0.5, 120, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.55);
    baseGrad.addColorStop(0, '#161d29');
    baseGrad.addColorStop(0.55, '#0e131c');
    baseGrad.addColorStop(1, '#080b11');
    c.fillStyle = baseGrad;
    c.fillRect(0, 0, W, H);

    // Flagstone grid & subtle bevels
    const tile = 64;
    for (let y = 0; y < H; y += tile) {
      for (let x = 0; x < W; x += tile) {
        const hash = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
        c.fillStyle = hash > 0.72 ? '#18212e' : hash > 0.35 ? '#121823' : '#0f141d';
        c.fillRect(x + 2, y + 2, tile - 4, tile - 4);
        c.strokeStyle = 'rgba(130, 150, 175, 0.08)';
        c.lineWidth = 1;
        c.strokeRect(x + 2.5, y + 2.5, tile - 5, tile - 5);
      }
    }

    // Center celestial sigil ring
    c.save();
    c.translate(W / 2, H / 2);
    c.strokeStyle = 'rgba(231, 189, 112, 0.14)';
    c.lineWidth = 2;
    for (const r of [140, 220, 310]) {
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.beginPath();
      c.moveTo(Math.cos(a) * 60, Math.sin(a) * 60);
      c.lineTo(Math.cos(a) * 310, Math.sin(a) * 310);
      c.stroke();
    }
    c.restore();

    // Deterministic ash/ember rubble & crimson moss accents
    let s = 1337;
    const rng = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 420; i++) {
      const x = rng() * W;
      const y = rng() * H;
      const r = 1 + rng() * 3.5;
      c.fillStyle = rng() > 0.88 ? 'rgba(186, 74, 82, 0.16)' : 'rgba(185, 200, 218, 0.07)';
      c.beginPath();
      c.ellipse(x, y, r * 1.4, r * 0.7, rng() * Math.PI, 0, Math.PI * 2);
      c.fill();
    }

    // Border ruin framing & inner ambient occlusion
    c.strokeStyle = '#4c5868';
    c.lineWidth = 6;
    c.strokeRect(24, 24, W - 48, H - 48);
    c.strokeStyle = 'rgba(231, 189, 112, 0.22)';
    c.lineWidth = 1.5;
    c.strokeRect(34, 34, W - 68, H - 68);

    this.arenaCache = off;

    // Pre-rendered viewport vignette
    const vig = document.createElement('canvas');
    vig.width = this.W;
    vig.height = this.H;
    const vc = vig.getContext('2d');
    const vg = vc.createRadialGradient(this.W * 0.5, this.H * 0.5, this.W * 0.26, this.W * 0.5, this.H * 0.5, this.W * 0.65);
    vg.addColorStop(0, 'rgba(6, 9, 14, 0)');
    vg.addColorStop(1, 'rgba(5, 7, 11, 0.62)');
    vc.fillStyle = vg;
    vc.fillRect(0, 0, this.W, this.H);
    this.vignetteCache = vig;
  }

  syncCanvasDPR() {
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    this.dpr = dpr;
    this.canvas.width = Math.round(this.W * dpr);
    this.canvas.height = Math.round(this.H * dpr);
  }

  actionDown(action) {
    return !!this.keys[String(this.controls[action] || '').toLowerCase()];
  }

  bindInputs() {
    window.addEventListener('resize', () => this.syncCanvasDPR());
    window.addEventListener('keydown', e => {
      if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      this.keys[k] = true;
      if (e.repeat) return;
      const action = Object.keys(this.controls).find(name => String(this.controls[name]).toLowerCase() === k);
      if (k === 'escape' || action === 'pause') {
        if (this.mode === 'playing') this.pause();
        else if (this.mode === 'paused') this.resume();
        else if (this.mode === 'shrine' || this.mode === 'mark') this.onModalClose();
        else if (this.mode === 'settings') this.restoreAfterSettings();
        return;
      }
      if (this.mode === 'playing') {
        if (action === 'dodge') this.dodge();
        if (action === 'interact') this.eHeld = true;
        const skill = action?.match(/^skill([1-4])$/);
        if (skill) this.useSkill(Number(skill[1]));
      }
    });

    window.addEventListener('keyup', e => {
      const k = e.key.toLowerCase();
      this.keys[k] = false;
      if (k === String(this.controls.interact).toLowerCase()) {
        this.eHeld = false;
        this.interactionProgress = 0;
        this.interactionTarget = null;
      }
    });

    window.addEventListener('blur', () => {
      this.keys = {};
      this.eHeld = false;
      this.padInteract = false;
      this.touchInteract = false;
      if (this.mode === 'playing') this.pause('Permainan dijeda karena jendela kehilangan fokus.');
    });

    this.canvas.addEventListener('pointermove', e => {
      const r = this.canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      this.mouse.x = ((e.clientX - r.left) / r.width) * this.W;
      this.mouse.y = ((e.clientY - r.top) / r.height) * this.H;
      this.mouse.active = true;
    });

    this.canvas.addEventListener('pointerdown', e => {
      this.audio.unlock();
      if (e.pointerType === 'mouse') {
        const r = this.canvas.getBoundingClientRect();
        if (!r.width || !r.height) return;
        this.mouse.x = ((e.clientX - r.left) / r.width) * this.W;
        this.mouse.y = ((e.clientY - r.top) / r.height) * this.H;
        this.mouse.active = true;
      }
    });

    document.getElementById('pauseBtn').addEventListener('click', () => {
      if (this.mode === 'playing') this.pause();
      else if (this.mode === 'paused') this.resume();
    });

    document.getElementById('speedBtn').addEventListener('click', () => {
      this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 4 : 1;
      document.getElementById('speedBtn').textContent = `×${this.speed}`;
      this.ui.toast(`Kecepatan simulasi ×${this.speed}`);
    });

    document.getElementById('restartBtn').addEventListener('click', () => {
      if (this.mode === 'playing') this.confirmRestart();
      else this.showTitle();
    });

    document.getElementById('settingsBtn').addEventListener('click', () => this.showSettings());
    document.getElementById('importSaveInput').addEventListener('change', e => {
      this.importSaveFile(e.target.files?.[0]);
      e.target.value = '';
    });

    this.bindTouch();
    this.ui.body.addEventListener('click', e => this.handleBodyAction(e));
    this.ui.body.addEventListener('change', e => {
      if (e.target.matches('[data-pact]')) {
        const checked = [...this.ui.body.querySelectorAll('[data-pact]:checked')];
        if (checked.length > 2) e.target.checked = false;
      }
    });
  }

  bindTouch() {
    const zone = document.getElementById('stickZone');
    const knob = document.getElementById('stickKnob');
    if (!zone || !knob) return;
    let pointer = null;
    let center = { x: 0, y: 0 };
    const reset = () => {
      this.touch = { x: 0, y: 0, active: false };
      knob.style.transform = 'translate(0,0)';
      pointer = null;
    };
    const move = e => {
      if (pointer !== e.pointerId) return;
      const dx = e.clientX - center.x;
      const dy = e.clientY - center.y;
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min(34, d);
      this.touch = { x: (dx / d) * m / 34, y: (dy / d) * m / 34, active: true };
      knob.style.transform = `translate(${this.touch.x * 34}px,${this.touch.y * 34}px)`;
    };
    zone.addEventListener('pointerdown', e => {
      pointer = e.pointerId;
      zone.setPointerCapture(pointer);
      const r = zone.getBoundingClientRect();
      center = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      move(e);
    });
    zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerup', reset);
    zone.addEventListener('pointercancel', reset);
    zone.addEventListener('lostpointercapture', reset);

    document.querySelectorAll('.mobile-actions button').forEach(btn => {
      const action = btn.dataset.action;
      const down = e => {
        e.preventDefault();
        this.audio.unlock();
        if (action === 'dodge') this.dodge();
        else if (action === 'interact') { this.touchInteract = true; this.eHeld = true; }
        else if (action.startsWith('skill')) this.useSkill(Number(action.slice(5)));
      };
      const up = () => {
        if (action === 'interact') {
          this.touchInteract = false;
          this.eHeld = false;
          this.interactionProgress = 0;
          this.interactionTarget = null;
        }
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
    });
  }

  freshPlayer(characterId = this.character) {
    const c = CHARACTERS[characterId] || CHARACTERS.Duelist;
    const u = this.save.upgrades;
    return {
      x: CONFIG.world.width / 2,
      y: CONFIG.world.height / 2,
      r: 11,
      hp: c.hp + u.vitality * 5,
      maxHp: c.hp + u.vitality * 5,
      stamina: c.stamina,
      maxStamina: c.stamina,
      speed: c.speed,
      damage: c.damage * (1 + u.arsenal * 0.025),
      attackRate: c.attackRate,
      fireCd: 0.1,
      daggerCd: 0,
      staRegen: 12,
      crit: 0.05 + u.fortune * 0.01,
      moveX: 0, moveY: 0, aimX: 1, aimY: 0,
      dodgeCd: 0, dodgeTime: 0, invuln: 0,
      dodgeVX: 0, dodgeVY: 0, dodgeId: 0,
      perfectTriggered: false, dodgeElapsed: 0,
      dashHitIds: [], curseHpPenalty: 0,
      dashCd: 0, quickCd: 0, smokeCd: 0, deadCd: 0,
      skillCd: { 1: 0, 2: 0, 3: 0, 4: 0 },
      dashAttack: 0, dashFrom: null, dashTo: null,
      quickdrawQueue: 0, quickdrawTimer: 0,
      smokeTimer: 0, deadmanUsed: false,
      ifritCd: 6, boreasPulse: 0.2, raijinCd: 2,
      gaiaAngle: 0, gaiaHit: 0, gaiaShield: 0,
      turretTimer: 0, turretCd: 0, turretPower: 1,
      turretPermanent: 1, turretDurationBonus: 0,
      rerolls: 1, weaponAngle: 0,
      character: characterId
    };
  }

  startRun(characterId = this.character, restore = null) {
    if (!restore && this.pendingRunPacts === undefined) {
      this.pendingRunCharacter = characterId;
      this.showPactSelection();
      return;
    }
    const selectedPacts = restore ? (restore.pacts || []) : (this.pendingRunPacts || []);
    this.pendingRunPacts = undefined;
    this.audio.unlock();
    this.audio.startMusic();
    this.character = characterId;
    this.save.selected = characterId;
    if (restore) {
      this.restoreRun(restore);
      return;
    }
    const p = this.freshPlayer(characterId);
    const initialSeed = (this.nextRunSeed ?? ((Date.now() ^ Math.floor(performance.now() * 1000)) >>> 0)) >>> 0;
    this.nextRunSeed = null;
    this.rngState = initialSeed;
    const firstShrineTimer = this.randomRange(CONFIG.run.shrineMin, CONFIG.run.shrineMax);

    this.s = {
      time: 0, duration: CONFIG.run.duration, rank: 1, stage: 1,
      player: p, level: 1, xp: 0, xpNeed: XP_TO_NEXT(1),
      ap: 0, sigil: 0, runEmbers: 0, bankedEmbers: 0,
      spirits: {},
      relics: characterId === 'Duelist' ? ['riposte'] : [],
      pacts: selectedPacts,
      pactMultiplier: 1 + selectedPacts.reduce((sum, id) => sum + (PACT_BONUSES[id] || 0), 0),
      curses: { fatigue: false, silenced: 0 },
      enemies: [], playerShots: [], enemyShots: [], zones: [],
      nodes: {}, particles: [], texts: [], orbs: [],
      shrines: [], marks: [], chests: [],
      boss: null, reaper: false, reaperStart: 0, portal: null,
      spawnTimer: 1.2, shrineTimer: firstShrineTimer, shrineWindow: 0,
      lastShrineAt: 0, bossIndex: 0, affixes: [],
      kills: 0, damageDealt: 0, damageTaken: 0,
      perfectDodges: 0, bossesDefeated: 0, eliteKills: 0,
      freeMarks: 0, dealCount: 0, pity: 0, damageTakenLast: 0,
      heat: 0, stageKills: 0,
      runSeed: initialSeed, rngState: this.rngState,
      lastDeathCause: '', reviveUsed: false, curseTimer: 0,
      log: [], spawnedMimicWindow: -1,
      interactProgress: 0, interactTarget: null,
      killFeed: [], suspendTime: 0, survivalEmbers: 0
    };

    this.mode = 'playing';
    this.pendingLevels = 0;
    this.speed = 1;
    this.interactionProgress = 0;
    this.interactionTarget = null;
    this.activeShrine = null;
    this.activeMark = null;
    this.log = ['Run dimulai. Cari XP, bangun Spirit, dan pelajari serangan musuh.'];
    this.ui.hideModal();
    this.ui.hudVisible(true);
    this.ui.toast(`${characterId} memasuki Ashen Reach.`);
    this.updateHUD();
    this.save.stats.runs++;
    this.persist();
  }

  restoreRun(suspend) {
    try {
      this.s = suspend;
      this.rngState = (suspend.rngState ?? suspend.runSeed) >>> 0;
      this.character = suspend.player.character || this.character;
      this.mode = 'playing';
      this.acc = 0;
      this.ui.hideModal();
      this.ui.hudVisible(true);
      this.ui.toast('Run dipulihkan dari Shrine.');
      this.log = suspend.log || [];
      this.persist();
    } catch {
      this.ui.toast('Save run tidak valid. Mulai run baru.', 'danger');
      this.startRun(this.character);
    }
  }

  showTitle() {
    this.mode = 'title';
    this.ui.hudVisible(false);
    this.ui.showModal({
      eyebrow: 'A DARK FANTASY ROGUELITE',
      title: 'ASHEN OATH',
      body: `<p>Setiap sumpah memiliki harga. Setiap run meninggalkan bekas.</p><div class="modal-columns"><div class="modal-box"><h3>PRECISION COMBAT</h3><p>Baca telegraph musuh, atur stamina, lakukan perfect dodge, lalu balas dengan Riposte.</p></div><div class="modal-box"><h3>BUILD YOUR OATH</h3><p>Pilih maksimal tiga Spirit, temukan Relic, dan putuskan apakah kekuatan tambahan pantas dibayar.</p></div></div><div class="modal-note">Build 0.4.0 · Run penuh dirancang 30 menit. Gunakan tombol ×4 untuk pengujian cepat. Save lokal tersimpan di browser ini.</div><div class="info-grid"><div class="info-tile"><span>EMBER CURRENCY</span><b>${this.save.embers}</b></div><div class="info-tile"><span>CHARACTERS</span><b>${this.save.unlocked.length}/4</b></div><div class="info-tile"><span>BEST RUN</span><b>${formatTime(this.save.stats.bestTime)}</b></div></div>`,
      actions: [
        ...(this.save.suspend
          ? [{ label: 'RESUME SUSPENDED RUN', primary: true, onClick: () => { const snap = this.save.suspend; clearSuspend(this.save); this.startRun(this.character, snap); } }]
          : [{ label: 'MULAI RUN', primary: true, onClick: () => this.startRun(this.character) }]),
        { label: 'HUB & UNLOCK', onClick: () => this.showHub() },
        { label: 'TUTORIAL', onClick: () => this.showTutorial() },
        { label: 'PENGATURAN', onClick: () => this.showSettings() },
        { label: 'IMPORT / EXPORT SAVE', onClick: () => this.showSaveTools() }
      ],
      closeable: false
    });
  }

  showPactSelection() {
    this.mode = 'pact-select';
    this.ui.hudVisible(false);
    const html = `<p>Sebelum run, ambil maksimal <b>dua Pact</b>. Harga kesulitan dan tambahan hadiah ditampilkan jelas. Pact bersifat sukarela dan tidak ada penalti karena melewatkannya.</p><div class="modal-list">${PACT_DEFINITIONS.map(p => `<label class="row-card"><div><b>${p.name}</b><small>${p.price}</small><small class="success-text">${p.reward}</small></div><input type="checkbox" data-pact="${p.id}" style="width:18px;height:18px;accent-color:#d8b36e"></label>`).join('')}</div><div class="modal-note">Maksimal dua Pact. Kombinasi meningkatkan multiplier Embers run, bukan Embers yang sudah diamankan di Shrine.</div>`;
    this.ui.showModal({
      eyebrow: 'OPTIONAL DIFFICULTY · HADES-STYLE PACTS',
      title: 'CHOOSE YOUR OATH',
      body: html,
      actions: [
        { label: 'MULAI TANPA PACT', onClick: () => { this.pendingRunPacts = []; this.startRun(this.pendingRunCharacter || this.character); } },
        {
          label: 'MULAI DENGAN PACT TERPILIH',
          primary: true,
          onClick: () => {
            const selected = [...this.ui.body.querySelectorAll('[data-pact]:checked')].map(x => x.dataset.pact);
            this.pendingRunPacts = selected;
            this.startRun(this.pendingRunCharacter || this.character);
          }
        }
      ],
      closeable: false
    });
  }

  showHub() {
    this.mode = 'hub';
    this.ui.hudVisible(false);
    const chars = Object.values(CHARACTERS);
    const charHTML = chars.map(c => {
      const unlocked = this.save.unlocked.includes(c.id);
      return `<div class="row-card"><div><b>${c.id} · ${c.title}</b><small>${c.description}</small><small>${unlocked ? `Terbuka · ${c.hp} HP · ${c.speed} SPD` : `Harga unlock: ${c.unlock} Embers`}</small></div><button data-hub="${c.id}" ${!unlocked && this.save.embers < c.unlock ? 'disabled' : ''}>${unlocked ? (this.save.selected === c.id ? 'DIPILIH' : 'PILIH') : 'UNLOCK'}</button></div>`;
    }).join('');
    const ups = [
      ['vitality', 'Ashen Vitality', 100, 'HP dasar +5 per rank'],
      ['arsenal', 'Whetstone Memory', 130, 'Damage dasar +2.5% per rank'],
      ['fortune', 'Fortune’s Thread', 150, 'Critical chance dasar +1% per rank']
    ];
    const upHTML = ups.map(([id, n, cost, d]) => `<div class="row-card"><div><b>${n} · Rank ${this.save.upgrades[id]}</b><small>${d} · Harga ${cost * (this.save.upgrades[id] + 1)} Embers</small></div><button data-upgrade="${id}" ${this.save.embers < cost * (this.save.upgrades[id] + 1) ? 'disabled' : ''}>UPGRADE</button></div>`).join('');
    this.ui.showModal({
      eyebrow: `THE ASHEN REFUGE · ${this.save.embers} EMBERS`,
      title: 'THE HUB',
      body: `<p>Habiskan Embers untuk membuka karakter dan peningkatan permanen ringan. Meta-upgrade dibatasi agar tidak merusak balance run.</p><div class="modal-section-title">CHARACTER ROSTER</div><div class="modal-list" id="hubCharacters">${charHTML}</div><div class="modal-section-title">PERMANENT MEMORIES</div><div class="modal-list">${upHTML}</div>`,
      actions: [
        { label: 'MULAI RUN', primary: true, onClick: () => this.startRun(this.save.selected) },
        { label: 'KEMBALI', onClick: () => this.showTitle() }
      ],
      closeable: false
    });
  }

  unlockCharacter(id) {
    const c = CHARACTERS[id];
    if (!c || this.save.unlocked.includes(id) || this.save.embers < c.unlock) return;
    this.save.embers -= c.unlock;
    this.save.unlocked.push(id);
    this.character = id;
    this.save.selected = id;
    this.persist();
    this.ui.toast(`${id} terbuka.`, 'success');
    this.showHub();
  }

  buyUpgrade(id) {
    const costs = { vitality: 100, arsenal: 130, fortune: 150 };
    const cost = costs[id] * (this.save.upgrades[id] + 1);
    if (this.save.embers < cost) return;
    this.save.embers -= cost;
    this.save.upgrades[id]++;
    this.persist();
    this.showHub();
    this.ui.toast('Peningkatan permanen dibeli.', 'success');
  }

  showTutorial() {
    this.ui.showModal({
      eyebrow: 'FIELD MANUAL',
      title: 'TUTORIAL',
      body: `<div class="modal-columns"><div class="modal-box"><h3>MOVEMENT</h3><p>WASD / panah untuk bergerak. Q untuk Dodge dengan biaya stamina. E ditahan 1,5 detik untuk mengaktifkan Shrine.</p></div><div class="modal-box"><h3>COMBAT</h3><p>Revolver menembak target prioritas otomatis. Dagger menyerang musuh yang menempel. Skill 1–4 memiliki cooldown.</p></div><div class="modal-box"><h3>PERFECT DODGE</h3><p>Dodge saat telegraph musuh berakhir dan serangannya masuk ke jarak hit. Riposte aktif hanya sekali per dodge dan memberi counter.</p></div><div class="modal-box"><h3>PROGRESSION</h3><p>XP menaikkan level. Pilih Spirit dan stat card. Maksimal tiga Spirit. AP dan Sigil dapat dibelanjakan atau dikonversi.</p></div><div class="modal-box"><h3>SHRINE & MARK</h3><p>Shrine asli memberi tempat upgrade/bank. Shrine mimic punya tanda halus dan bisa dibatalkan selama proses hold. Summoning Mark menukar kutukan dengan Relic.</p></div><div class="modal-box"><h3>REAPER</h3><p>Menit 30 Reaper muncul. Portal Escape terbuka setelah jeda; Slay memberi hadiah lebih besar. Countdown final terlihat.</p></div></div>`,
      actions: [{ label: 'MENGERTI', primary: true, onClick: () => { this.save.tutorialSeen = true; this.persist(); this.showTitle(); } }]
    });
  }

  showSettings() {
    this.settingsReturnMode = this.mode;
    this.mode = 'settings';
    const s = this.save.settings;
    const controlLabels = {
      up: 'Gerak atas', down: 'Gerak bawah', left: 'Gerak kiri', right: 'Gerak kanan',
      dodge: 'Dodge', interact: 'Interaksi',
      skill1: 'Skill 1', skill2: 'Skill 2', skill3: 'Skill 3', skill4: 'Skill 4',
      pause: 'Pause'
    };
    const controlFields = Object.entries(controlLabels).map(([key, label]) => `<div class="field-row keybind-row"><label>${label}</label><input class="keybind-input" type="text" maxlength="1" data-control="${key}" value="${this.controls[key]}" aria-label="${label}"></div>`).join('');
    this.ui.showModal({
      eyebrow: 'ACCESSIBILITY & AUDIO',
      title: 'PENGATURAN',
      body: `<div class="field-row"><label>Master volume <b id="masterVal">${Math.round(s.master * 100)}%</b></label><input id="masterRange" type="range" min="0" max="1" step="0.05" value="${s.master}"></div><div class="field-row"><label>Music volume <b id="musicVal">${Math.round(s.music * 100)}%</b></label><input id="musicRange" type="range" min="0" max="1" step="0.05" value="${s.music}"></div><div class="field-row"><label>SFX volume <b id="sfxVal">${Math.round(s.sfx * 100)}%</b></label><input id="sfxRange" type="range" min="0" max="1" step="0.05" value="${s.sfx}"></div><div class="field-row"><label>Screen shake</label><select id="shakeSelect"><option value="true" ${s.screenShake ? 'selected' : ''}>Aktif</option><option value="false" ${!s.screenShake ? 'selected' : ''}>Nonaktif</option></select></div><div class="field-row"><label>Reduced flashes / efek menyala</label><select id="flashSelect"><option value="false" ${!s.reducedFlashes ? 'selected' : ''}>Normal</option><option value="true" ${s.reducedFlashes ? 'selected' : ''}>Kurangi</option></select></div><div class="field-row"><label>Ukuran teks</label><select id="textScale"><option value="1" ${s.textScale === 1 ? 'selected' : ''}>Normal</option><option value="1.15" ${s.textScale === 1.15 ? 'selected' : ''}>Besar</option><option value="1.3" ${s.textScale === 1.3 ? 'selected' : ''}>Sangat besar</option></select></div><div class="field-row"><label>Color assistance</label><select id="colorAssist"><option value="false" ${!s.colorAssist ? 'selected' : ''}>Warna default</option><option value="true" ${s.colorAssist ? 'selected' : ''}>Pola + warna alternatif</option></select></div><div class="modal-section-title">KEYBOARD REMAPPING · KLIK KOLOM, LALU TEKAN TOMBOL</div><div class="modal-columns keybind-grid">${controlFields}</div>`,
      actions: [
        { label: 'SIMPAN', primary: true, onClick: () => { this.readSettings(); this.persist(); this.restoreAfterSettings(); } },
        { label: 'TUTUP', onClick: () => this.restoreAfterSettings() }
      ]
    });

    ['master', 'music', 'sfx'].forEach(k => {
      const el = document.getElementById(`${k}Range`);
      el.addEventListener('input', () => {
        s[k] = Number(el.value);
        document.getElementById(`${k}Val`).textContent = `${Math.round(s[k] * 100)}%`;
        this.audio.settings = s;
        this.audio.applySettings();
        this.applyAccessibility();
      });
    });

    document.querySelectorAll('[data-control]').forEach(el => {
      el.addEventListener('focus', () => { el.value = ''; el.placeholder = 'Tekan tombol'; });
      el.addEventListener('keydown', e => {
        e.preventDefault();
        e.stopPropagation();
        if (e.key.length === 1 && !/\s/.test(e.key)) {
          el.value = e.key.toLowerCase();
          el.placeholder = '';
          el.blur();
        }
      });
      el.addEventListener('blur', () => {
        if (!el.value) el.value = this.controls[el.dataset.control] || '';
        el.placeholder = '';
      });
    });
  }

  restoreAfterSettings() {
    const mode = this.settingsReturnMode;
    if (mode === 'title') this.showTitle();
    else if (mode === 'paused') this.showPause();
    else if (mode === 'hub') this.showHub();
    else if (mode === 'pact-select') this.showPactSelection();
    else if (mode === 'shrine' && this.s) this.openShrine(this.activeShrine || this.s.shrines.find(x => !x.fake) || { life: 30 });
    else if (mode === 'playing') { this.mode = 'playing'; this.ui.hideModal(); }
    else { this.mode = mode || 'title'; this.ui.hideModal(); }
  }

  readSettings() {
    const s = this.save.settings;
    const next = { ...this.controls };
    const seen = new Set();
    for (const key of Object.keys(next)) {
      const input = document.querySelector(`[data-control="${key}"]`);
      const value = input?.value?.trim().toLowerCase();
      if (value && /^[a-z0-9]$/.test(value) && (!seen.has(value) || value === this.controls[key])) {
        next[key] = value;
        seen.add(value);
      } else if (value && seen.has(value) && value !== this.controls[key]) {
        this.ui.toast('Tombol bentrok. Mapping lama dipertahankan untuk kontrol ini.', 'danger');
      }
    }
    this.controls = next;
    this.save.controls = { ...this.controls };
    s.screenShake = document.getElementById('shakeSelect').value === 'true';
    s.reducedFlashes = document.getElementById('flashSelect').value === 'true';
    s.textScale = Number(document.getElementById('textScale').value);
    s.colorAssist = document.getElementById('colorAssist').value === 'true';
    this.audio.settings = s;
    this.audio.applySettings();
    this.applyAccessibility();
  }

  applyAccessibility() {
    document.body.classList.toggle('color-assist', !!this.save.settings.colorAssist);
    document.documentElement.style.setProperty('--ui-scale', String(this.save.settings.textScale || 1));
  }

  showSaveTools() {
    this.ui.showModal({
      eyebrow: 'LOCAL STORAGE',
      title: 'SAVE MANAGEMENT',
      body: `<p>Progres game disimpan di localStorage browser. Gunakan export untuk membuat backup, terutama sebelum mengganti perangkat atau membersihkan data browser.</p><div class="info-grid"><div class="info-tile"><span>EMBERS</span><b>${this.save.embers}</b></div><div class="info-tile"><span>RUNS</span><b>${this.save.stats.runs}</b></div><div class="info-tile"><span>BEST</span><b>${formatTime(this.save.stats.bestTime)}</b></div></div>`,
      actions: [
        { label: 'EXPORT JSON', primary: true, onClick: () => this.downloadSave() },
        { label: 'IMPORT JSON', onClick: () => document.getElementById('importSaveInput').click() },
        { label: 'KEMBALI', onClick: () => this.showTitle() }
      ]
    });
  }

  downloadSave() {
    const blob = new Blob([exportSave(this.save)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ashen-oath-save.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  async importSaveFile(file) {
    if (!file) return;
    try {
      this.save = importSave(await file.text());
      this.persist();
      this.showTitle();
      this.ui.toast('Save berhasil diimpor.', 'success');
    } catch (e) {
      this.ui.toast(e.message || 'Gagal mengimpor save.', 'danger');
    }
  }

  persist() { saveGame(this.save); }

  showPause(reason = '') {
    this.mode = 'paused';
    this.ui.showModal({
      eyebrow: 'RUN PAUSED',
      title: 'PAUSED',
      body: `<p>${reason || 'Ambil napas. Run berhenti sementara.'}</p><div class="info-grid"><div class="info-tile"><span>SURVIVED</span><b>${formatTime(this.s?.time || 0)}</b></div><div class="info-tile"><span>LEVEL</span><b>${this.s?.level || 1}</b></div><div class="info-tile"><span>EMBER BANKED</span><b>${this.s?.bankedEmbers || 0}</b></div></div>`,
      actions: [
        { label: 'LANJUTKAN', primary: true, onClick: () => this.resume() },
        { label: 'PENGATURAN', onClick: () => this.showSettings() },
        { label: 'ULANG RUN', danger: true, onClick: () => this.startRun(this.character) },
        { label: 'KEMBALI KE MENU', onClick: () => this.showTitle() }
      ],
      closeable: false
    });
  }

  pause(reason) {
    if (this.mode !== 'playing') return;
    this.audio.stopMusic();
    this.showPause(reason);
  }

  resume() {
    if (this.mode !== 'paused') return;
    this.mode = 'playing';
    this.ui.hideModal();
    this.audio.unlock();
    this.audio.startMusic();
    this.last = performance.now();
  }

  confirmRestart() {
    this.ui.showModal({
      eyebrow: 'ABANDON RUN',
      title: 'MULAI ULANG?',
      body: 'Run yang sedang berjalan akan berakhir tanpa konversi hadiah. Lanjutkan?',
      actions: [
        { label: 'ULANG RUN', danger: true, onClick: () => this.startRun(this.character) },
        { label: 'LANJUTKAN', primary: true, onClick: () => this.ui.hideModal() }
      ]
    });
  }

  onModalClose() {
    if (this.mode === 'paused') this.resume();
    else if (this.mode === 'settings') this.restoreAfterSettings();
    else if (this.mode === 'playing') this.ui.hideModal();
    else if (this.mode === 'shrine' || this.mode === 'mark') { this.mode = 'playing'; this.ui.hideModal(); }
    else if (this.mode === 'levelup') {}
    else if (this.mode === 'title') this.showTitle();
    else if (this.mode === 'hub' || this.mode === 'tutorial' || this.mode === 'save-tools') this.showTitle();
    else this.ui.hideModal();
  }

  showLevelUp() {
    if (this.pendingLevels <= 0) { this.mode = 'playing'; return; }
    this.pendingLevels--;
    this.mode = 'levelup';
    this.audio.play('level');
    this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 18);
    const cards = this.generateLevelCards();
    this.ui.showCards({
      eyebrow: `LEVEL ${this.level} · +1 AP`,
      title: 'CHOOSE YOUR ASCENSION',
      subtitle: 'Tiga pilihan. Pilih satu untuk membentuk run ini.',
      cards: cards.map(c => ({
        tag: c.tag || c.rarity || 'UPGRADE',
        name: c.name,
        description: c.description,
        foot: c.foot || 'PILIH',
        onChoose: () => { c.apply(); this.logEvent(`${c.name} dipilih.`); this.completeLevelUp(); }
      })),
      footerActions: [{ label: `REROLL (${this.player.rerolls})`, disabled: this.player.rerolls <= 0, onClick: () => this.rerollCards() }]
    });
  }

  completeLevelUp() {
    if (this.pendingLevels > 0) this.showLevelUp();
    else { this.mode = 'playing'; this.ui.hideModal(); this.updateHUD(); }
  }

  generateLevelCards() {
    const pool = [];
    Object.keys(SPIRITS).forEach(name => {
      const lv = this.spirits[name] || 0;
      if (lv < 10 && (lv > 0 || Object.keys(this.spirits).length < 3)) {
        pool.push({
          id: `spirit:${name}`,
          tag: lv ? 'SPIRIT · UPGRADE' : 'SPIRIT · NEW',
          name: lv ? `${name} · Level ${lv + 1}` : `Summon ${name}`,
          description: `${SPIRITS[name].role}. ${lv ? `Naikkan level ${name} menjadi ${lv + 1}.` : 'Tambahkan Spirit ke build (slot maksimal 3).'} ${lv === 9 ? `Evolution Lv.10: ${SPIRIT_EVOLUTIONS[name]}` : ''}`,
          foot: lv ? `LV ${lv} → ${lv + 1}` : 'SLOT SPIRIT',
          apply: () => { this.spirits[name] = Math.min(10, (this.spirits[name] || 0) + 1); }
        });
      }
    });
    STAT_CARDS.forEach(c => pool.push({ id: `stat:${c.id}`, tag: c.rarity, name: c.name, description: c.description, apply: () => c.apply(this.player) }));
    const picks = [];
    const spiritPool = pool.filter(c => c.id.startsWith('spirit:'));
    if (spiritPool.length && Object.keys(this.spirits).length < 3) picks.push(this.pick(spiritPool));
    while (picks.length < 3) {
      const remaining = pool.filter(c => !picks.includes(c));
      if (!remaining.length) break;
      picks.push(this.pick(remaining));
    }
    return picks;
  }

  rerollCards() {
    if (this.mode !== 'levelup' || this.player.rerolls <= 0) return;
    this.player.rerolls--;
    const cards = this.generateLevelCards();
    this.ui.showCards({
      eyebrow: `LEVEL ${this.level} · REROLL`,
      title: 'CHOOSE YOUR ASCENSION',
      subtitle: 'Pilihan diganti. Pilih satu.',
      cards: cards.map(c => ({
        tag: c.tag || c.rarity || 'UPGRADE',
        name: c.name,
        description: c.description,
        foot: c.foot || 'PILIH',
        onChoose: () => { c.apply(); this.logEvent(`${c.name} dipilih.`); this.completeLevelUp(); }
      })),
      footerActions: [{ label: `REROLL (${this.player.rerolls})`, disabled: this.player.rerolls <= 0, onClick: () => this.rerollCards() }]
    });
  }

  addXP(amount) {
    this.xp += amount;
    let safety = 0;
    while (this.xp >= this.xpNeed && safety++ < 20) {
      this.xp -= this.xpNeed;
      this.s.level++;
      this.s.xpNeed = XP_TO_NEXT(this.level);
      this.s.ap += 1;
      this.pendingLevels++;
    }
    if (this.pendingLevels > 0 && this.mode === 'playing') this.showLevelUp();
  }

  logEvent(text) {
    this.log.push(text);
    if (this.log.length > 24) this.log.shift();
  }

  random() {
    this.rngState = (Math.imul(this.rngState || 1, 1664525) + 1013904223) >>> 0;
    if (this.s) this.s.rngState = this.rngState;
    return this.rngState / 4294967296;
  }

  randomRange(min, max) { return min + this.random() * (max - min); }
  pick(arr) { return arr?.length ? arr[Math.floor(this.random() * arr.length)] : undefined; }

  get player() { return this.s?.player; }
  get time() { return this.s?.time || 0; }
  get level() { return this.s?.level || 1; }
  get xp() { return this.s?.xp || 0; }
  set xp(v) { if (this.s) this.s.xp = v; }
  get xpNeed() { return this.s?.xpNeed || XP_TO_NEXT(1); }
  get spirits() { return this.s?.spirits || {}; }
  get relics() { return this.s?.relics || []; }
  get ap() { return this.s?.ap || 0; }
  set ap(v) { if (this.s) this.s.ap = Math.max(0, v); }
  get sigil() { return this.s?.sigil || 0; }
  set sigil(v) { if (this.s) this.s.sigil = Math.max(0, v); }
  get kills() { return this.s?.kills || 0; }
  get bossesDefeated() { return this.s?.bossesDefeated || 0; }
  get perfectDodges() { return this.s?.perfectDodges || 0; }
  get rank() { return this.s?.rank || 1; }
  get boss() { return this.s?.boss || null; }
  get reaper() { return this.s?.reaper || false; }
  get damageDealt() { return this.s?.damageDealt || 0; }
  get damageTaken() { return this.s?.damageTaken || 0; }

  handleBodyAction(e) {
    const h = e.target.closest('[data-hub]');
    if (h) {
      const id = h.dataset.hub;
      if (this.save.unlocked.includes(id)) {
        this.save.selected = id;
        this.character = id;
        this.persist();
        this.showHub();
        this.ui.toast(`${id} dipilih.`);
      } else this.unlockCharacter(id);
      return;
    }
    const u = e.target.closest('[data-upgrade]');
    if (u) { this.buyUpgrade(u.dataset.upgrade); return; }
    const sh = e.target.closest('[data-shrine]');
    if (sh) { this.buyShrineUpgrade(sh.dataset.shrine); return; }
    const node = e.target.closest('[data-node]');
    if (node) { this.buySigilNode(node.dataset.node); return; }
    const contract = e.target.closest('[data-contract]');
    if (contract) {
      const idx = Number(contract.dataset.contract);
      this.acceptContract(idx, this.currentOffers?.[idx], this.currentPityDue);
      return;
    }
    const replace = e.target.closest('[data-replace]');
    if (replace) {
      const pending = this.s.pendingRelic;
      if (pending) {
        this.removeRelicAt(Number(replace.dataset.replace));
        this.grantRelic(pending);
        this.s.pendingRelic = null;
        this.ui.hideModal();
        this.ui.toast('Relic diganti.', 'success');
        this.updateHUD();
      }
    }
  }

  reaperRemaining() { return this.s?.reaper ? Math.max(0, CONFIG.run.reaperKillDelay - (this.s.time - this.s.reaperStart)) : null; }
  formatTime(t) { return formatTime(t); }

  grantRelic(id) {
    if (!id || this.hasRelic(id) || this.s.relics.length >= 3) return false;
    this.s.relics.push(id);
    const p = this.player;
    const effect = this.relicData(id)?.effect;
    if (effect === 'earth' && !p.gaiaHeartApplied) { p.maxHp += 8; p.hp = Math.min(p.maxHp, p.hp + 8); p.gaiaHeartApplied = true; }
    if (effect === 'guard' && !p.ironVowApplied) { p.speed *= 0.97; p.ironVowApplied = true; }
    return true;
  }

  removeRelicAt(index) {
    const id = this.s.relics[index];
    if (!id) return null;
    const effect = this.relicData(id)?.effect;
    const p = this.player;
    this.s.relics.splice(index, 1);
    if (effect === 'earth' && p.gaiaHeartApplied) { p.maxHp = Math.max(1, p.maxHp - 8); p.hp = Math.min(p.hp, p.maxHp); p.gaiaHeartApplied = false; }
    if (effect === 'guard' && p.ironVowApplied) { p.speed /= 0.97; p.ironVowApplied = false; }
    return id;
  }

  relicData(id) { return RELICS.find(r => r.id === id); }
  hasRelic(id) { return this.relics.includes(id); }
  relicEffect(effect) { return this.relics.some(id => this.relicData(id)?.effect === effect); }
  dodgeCost() { return 25 * (this.s?.curses.fatigue ? 1.5 : 1) * (this.s?.dodgeCostMultiplier || 1); }
  currentInteraction() { return this.interactionTarget; }

  nearestObjective() {
    if (!this.s) return null;
    const items = [
      ...this.s.shrines.filter(x => !x.fake).map(o => ({ x: o.x, y: o.y, label: 'Shrine', kind: 'shrine' })),
      ...this.s.marks.map(o => ({ x: o.x, y: o.y, label: 'Summoning Mark', kind: 'mark' }))
    ];
    if (!items.length) return null;
    items.sort((a, b) => Math.hypot(a.x - this.player.x, a.y - this.player.y) - Math.hypot(b.x - this.player.x, b.y - this.player.y));
    return items[0];
  }

  compassGlyph(x, y) {
    const a = Math.atan2(y - this.player.y, x - this.player.x);
    const glyph = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
    return glyph[Math.round(((a + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8];
  }

  camera() {
    const p = this.player;
    return {
      x: clamp(p.x - this.W / 2, 0, CONFIG.world.width - this.W),
      y: clamp(p.y - this.H / 2, 0, CONFIG.world.height - this.H)
    };
  }

  worldMouse() {
    const c = this.camera();
    return { x: this.mouse.x + c.x, y: this.mouse.y + c.y };
  }

  addParticle(x, y, color, count = 5, size = 3, speed = 100) {
    if (!this.s) return;
    if (this.save.settings.reducedFlashes) count = Math.ceil(count * 0.45);
    for (let i = 0; i < count && this.s.particles.length < CONFIG.performance.maxParticles; i++) {
      const a = this.randomRange(0, Math.PI * 2);
      const v = this.randomRange(speed * 0.25, speed);
      const p = this.particlePool.pop() || {};
      Object.assign(p, {
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: this.randomRange(0.18, 0.55),
        max: 0.55,
        color,
        size: this.randomRange(size * 0.5, size)
      });
      this.s.particles.push(p);
    }
  }

  floatText(x, y, text, color = '#f1d08a') {
    if (!this.s) return;
    this.s.texts.push({ x, y, text, color, life: 0.85, max: 0.85 });
    if (this.s.texts.length > 80) this.s.texts.shift();
  }

  spawnOrb(x, y, value) { this.s.orbs.push({ x, y, value, r: 4, life: 50 }); }
  spawnChest(x, y) { this.s.chests.push({ x, y, r: 10, opened: false }); }

  spawnEnemy(type = 'thrall', elite = false, hunted = false) {
    const base = ENEMIES[type] || ENEMIES.thrall;
    const s = this.s;
    const stage = Math.min(6, Math.floor(s.time / 300) + 1);
    const scale = 1 + (stage - 1) * 0.12;
    const angle = this.randomRange(0, Math.PI * 2);
    const distance = this.randomRange(410, 560);
    const x = clamp(this.player.x + Math.cos(angle) * distance, 40, CONFIG.world.width - 40);
    const y = clamp(this.player.y + Math.sin(angle) * distance, 40, CONFIG.world.height - 40);
    const rank = (elite || type === 'brute') ? 3 : stage >= 4 && this.random() < 0.08 ? 2 : stage >= 2 && this.random() < 0.14 ? 2 : 1;
    const rankScale = rank === 3 ? 2.35 : rank === 2 ? 1.45 : 1;
    const pactSpeed = s.pacts.includes('swift-hunt') ? 1.15 : 1;
    const e = {
      id: this.random().toString(36).slice(2),
      type, name: base.name,
      hp: base.hp * scale * rankScale,
      maxHp: base.hp * scale * rankScale,
      damage: base.damage * (1 + (stage - 1) * 0.08) * (rank === 3 ? 1.4 : rank === 2 ? 1.15 : 1),
      speed: base.speed * Math.min(1.3, 1 + (stage - 1) * 0.05) * (rank === 3 ? 0.86 : 1) * pactSpeed * (hunted ? 1.18 : 1),
      baseSpeed: base.speed,
      r: base.r + (rank === 3 ? 3 : rank === 2 ? 1 : 0),
      xp: base.xp * rank,
      color: base.color,
      behavior: base.behavior,
      windup: base.windup,
      recovery: base.recovery,
      range: base.range,
      rank, boss: false, elite: rank === 3, hunted,
      huntedTime: hunted ? 60 : 0,
      dead: false, mode: 'chase',
      timer: this.randomRange(0.2, 0.8),
      attackCd: this.randomRange(0.3, 1.8),
      vx: 0, vy: 0, faceX: 0, faceY: 0,
      bleed: 0, bleedStacks: 0, bleedTick: 0,
      burn: 0, burnTick: 0, cold: 0, frozen: 0,
      slow: 0, blind: 0, knock: 0, stun: 0,
      hitFlash: 0,
      phase: 0, phaseTimer: this.randomRange(1, 2),
      buffed: 0, shielding: false, lastDodgedId: 0,
      affix: null, zoneTimer: 0
    };
    s.enemies.push(e);
    return e;
  }

  spawnBoss(kind) {
    const base = BOSSES[kind];
    if (!base) return;
    const stage = Math.min(6, Math.floor(this.time / 300) + 1);
    const scale = 1 + (stage - 1) * 0.16;
    const angle = this.randomRange(0, Math.PI * 2);
    const x = clamp(this.player.x + Math.cos(angle) * 380, 100, CONFIG.world.width - 100);
    const y = clamp(this.player.y + Math.sin(angle) * 300, 100, CONFIG.world.height - 100);
    const affixes = kind === 'reaper' ? [] : [this.pick(base.affixes)];
    if (kind !== 'reaper' && this.random() < 0.28) {
      const second = this.pick(base.affixes.filter(a => !affixes.includes(a)));
      if (second) affixes.push(second);
    }
    const affix = affixes[0] || null;
    const b = {
      id: 'boss-' + kind + '-' + Math.floor(this.time * 1000),
      type: kind, name: base.name,
      hp: base.hp * scale, maxHp: base.hp * scale,
      damage: base.damage * (1 + (stage - 1) * 0.08),
      speed: base.speed, r: base.r, color: base.color,
      x, y, x0: x, y0: y, xp: base.xp,
      behavior: base.behavior, boss: true, dead: false,
      elite: true, rank: 4, mode: 'chase',
      timer: 1.2, attackCd: 2.2, phase: 0, phaseTimer: 0,
      affix, affixes, windup: 1.0, recovery: 1.2,
      bleed: 0, bleedStacks: 0, bleedTick: 0,
      burn: 0, burnTick: 0, cold: 0, frozen: 0,
      slow: 0, stun: 0, hitFlash: 0, zoneTimer: 0, lastDodgedId: 0
    };
    if (affixes.includes('Swift')) { b.speed *= 1.22; b.attackCd *= 0.82; }
    if (affixes.includes('Armored')) { b.maxHp *= 1.22; b.hp = b.maxHp; }
    if (affixes.includes('Bloodbound')) b.regen = 0.6;
    if (this.s.pacts.includes('swift-hunt')) b.speed *= 1.15;
    this.s.enemies.push(b);
    this.s.boss = b;
    this.audio.play('boss');
    this.logEvent(`${b.name} memasuki arena${affixes.length ? ` · Affix ${affixes.join(' + ')}` : ''}.`);
    this.ui.toast(`${b.name} APPROACHES`, 'danger');
  }

  damageEnemy(e, amount, kind = 'physical', canCrit = false) {
    if (!e || e.dead) return 0;
    let mult = 1;
    const p = this.player;
    if (e.type === 'shield' && e.shielding) {
      const a = Math.atan2(p.y - e.y, p.x - e.x);
      const f = Math.atan2(e.faceY || 0, e.faceX || 1);
      if (Math.abs(angleDiff(a, f)) < 1.35) mult = 0.22;
    }
    if (kind === 'fire') mult *= (ENEMIES[e.type]?.resistance?.fire ?? 1) * (this.relicEffect('fire') ? 1.25 : 1);
    if (kind === 'ice') mult *= ENEMIES[e.type]?.resistance?.ice ?? 1;
    if (kind === 'bleed') mult *= ENEMIES[e.type]?.resistance?.bleed ?? 1;
    if (e.boss && kind === 'ice') mult *= 0.75;
    if (e.cursed > 0) mult *= 1.15;
    if (kind === 'curse' && this.s.nodes?.cursecraft) mult *= this.s.curseBonus || 1.2;
    if (this.s.nodes?.soulwell && ['bleed', 'fire', 'lightning'].includes(kind)) mult *= this.s.statusBonus || 1.15;
    if (this.character === 'Warden' && this.s.ironMarchDamage && ['warden', 'dash'].includes(kind)) mult *= this.s.ironMarchDamage;
    if (this.relicEffect('hunter') && e.hp / e.maxHp > 0.65) mult *= 1.12;
    if (this.relicEffect('desperation') && p.hp / p.maxHp < 0.4) mult *= 1.18;
    if (this.spirits.Ifrit && this.spirits.Boreas && kind === 'fire' && e.frozen > 0) mult *= 1.35;
    if (this.spirits.Ifrit >= 10 && kind === 'fire' && e.burn > 0) mult *= 1.2;
    if (e.boss && e.affixes?.includes('Armored')) mult *= 0.85;
    if (this.spirits.Ifrit && this.spirits.Raijin && kind === 'lightning' && e.burn > 0) mult *= 1.2;
    if (this.spirits.Boreas && this.spirits.Gaia && e.frozen > 0) mult *= 1.12;
    if (canCrit && this.random() < p.crit) {
      mult *= 1.8;
      this.floatText(e.x, e.y - 8, 'CRIT', '#fff0ad');
    }

    const dealt = Math.max(0.1, amount * mult);
    e.hp -= dealt;
    e.hitFlash = 0.09;
    this.s.damageDealt += dealt;
    if (e.boss && e.hp < 0) e.hp = 0;
    if (kind !== 'bleed' && dealt > 8 && this.random() < 0.16) {
      this.addParticle(e.x, e.y, kind === 'fire' ? '#f08a4b' : kind === 'ice' ? '#9be8fb' : '#e4d8bd', 2);
    }
    if (e.hp <= 0) this.killEnemy(e, kind);
    return dealt;
  }

  applyBleed(e, duration = CONFIG.combat.bleedDuration) {
    if (e.dead) return;
    e.bleed = Math.max(e.bleed, duration);
    e.bleedStacks = Math.min(CONFIG.combat.bleedMaxStacks, (e.bleedStacks || 0) + 1);
    if (!e.bleedTick) e.bleedTick = CONFIG.combat.bleedInterval;
  }

  applyBurn(e, duration = CONFIG.combat.burnDuration) {
    if (e.dead) return;
    e.burn = Math.max(e.burn, duration);
    if (!e.burnTick) e.burnTick = CONFIG.combat.burnInterval;
  }

  killEnemy(e, source = 'physical') {
    if (e.dead) return;
    e.dead = true;
    this.s.kills++;
    this.s.stageKills++;
    if (e.boss) {
      this.s.bossesDefeated++;
      this.s.boss = null;
      this.s.sigil += 2;
      this.s.ap += 3;
      this.spawnMark(e.x, e.y, true);
      this.s.runEmbers += 30;
      this.hitstop = 0.08;
      this.logEvent(`${e.name} dikalahkan. Mark iblis muncul.`);
      this.ui.toast(`${e.name} defeated · Summoning Mark spawned`, 'success');
      if (e.type === 'reaper') { this.endRun('slay', 'The Reaper'); return; }
    } else {
      this.spawnOrb(e.x, e.y, e.xp);
      if (e.elite) { this.s.eliteKills++; if (this.random() < 0.35) this.s.sigil += 1; }
      if (this.relicEffect('heal') && !this.s.pacts.includes('no-respite') && this.random() < 0.22) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1.5);
      }
      if (this.random() < 0.012) this.spawnChest(e.x, e.y);
    }
    if (e.hunted) this.floatText(e.x, e.y, 'HUNTED', '#f28b8b');
    if (this.s.nodes?.salvage && this.s.kills % 10 === 0) {
      this.s.runEmbers += 5;
      this.logEvent('Salvage Protocol: +5 Embers.');
    }
    this.addParticle(e.x, e.y, e.color, 9, 4, 140);
  }

  spawnMark(x, y, guaranteed = false) {
    const free = !guaranteed && this.random() < CONFIG.economy.freeMarkChance;
    this.s.marks.push({ x, y, free, guaranteed, life: 70, opened: false });
  }

  updateRunEvents(dt) {
    const s = this.s;
    const previousStage = s.stage;
    s.stage = Math.min(6, Math.floor(s.time / 300) + 1);
    s.rank = 1 + Math.min(2, Math.floor(s.time / 600));
    if (s.stage !== previousStage) this.audio.setPhase(s.stage, !!s.reaper);
    if (s.time >= CONFIG.run.mimicUnlock && !this.save.mimicUnlocked) {
      this.save.mimicUnlocked = true;
      this.persist();
    }

    while (s.bossIndex < CONFIG.run.bossTimes.length && s.time >= CONFIG.run.bossTimes[s.bossIndex]) {
      const idx = s.bossIndex++;
      if (s.boss && !s.boss.dead) {
        s.boss.maxHp *= 1.08;
        s.boss.hp = Math.min(s.boss.maxHp, s.boss.hp * 1.08);
        s.boss.damage *= 1.06;
        this.logEvent('Boss yang masih hidup menguat karena Stage berikutnya.');
        this.ui.toast('THE BOSS GROWS STRONGER', 'danger');
      } else {
        this.spawnBoss(idx === 2 ? 'matriarch' : 'gravewarden');
      }
    }

    if (!s.reaper && s.time >= s.duration) {
      s.reaperStart = s.time;
      this.spawnBoss('reaper');
      s.reaper = s.boss;
      this.audio.setPhase(s.stage, true);
      this.ui.toast('THE REAPER HAS FOUND YOU', 'danger');
    }

    if (s.reaper && !s.reaper.dead) {
      const elapsed = s.time - s.reaperStart;
      if (!s.portal && elapsed >= CONFIG.run.reaperPortalDelay) {
        s.portal = {
          x: clamp(this.player.x + this.randomRange(-180, 180), 100, CONFIG.world.width - 100),
          y: clamp(this.player.y + this.randomRange(-180, 180), 100, CONFIG.world.height - 100),
          active: true
        };
        this.ui.toast('PORTAL TERBUKA · ESCAPE ATAU SLAY', 'success');
      }
      if (elapsed >= CONFIG.run.reaperKillDelay) {
        this.damagePlayer(999, 'The Reaper’s Final Bell', true);
      }
    }

    s.shrineTimer -= dt;
    if (s.shrineTimer <= 0) {
      this.spawnShrine();
      s.shrineTimer = this.randomRange(CONFIG.run.shrineMin, CONFIG.run.shrineMax);
    }

    for (const sh of s.shrines) sh.life -= dt;
    s.shrines = s.shrines.filter(x => x.life > 0);
    for (const mark of s.marks) mark.life -= dt;
    s.marks = s.marks.filter(x => x.life > 0);

    for (const chest of s.chests) {
      if (!chest.opened && dist(this.player, chest) < this.player.r + chest.r + 12) {
        chest.opened = true;
        this.openChest(chest);
      }
    }
    s.survivalEmbers = Math.floor(s.time / 60) * CONFIG.economy.embersPerMinute;
  }

  spawnShrine() {
    const s = this.s;
    const angle = this.randomRange(0, Math.PI * 2);
    const d = this.randomRange(240, 420);
    const x = clamp(this.player.x + Math.cos(angle) * d, 100, CONFIG.world.width - 100);
    const y = clamp(this.player.y + Math.sin(angle) * d, 100, CONFIG.world.height - 100);
    s.shrines = s.shrines.filter(x => x.fake);
    s.shrines.push({ x, y, fake: false, life: CONFIG.run.shrineLife + (this.relicEffect('shrine') ? 15 : 0), kind: 'shrine', glow: this.randomRange(0, 6) });
    s.shrineWindow++;
    if (this.save.mimicUnlocked && s.spawnedMimicWindow !== s.shrineWindow && this.random() < 0.62) {
      const a = this.randomRange(0, Math.PI * 2);
      const dd = this.randomRange(160, 360);
      s.shrines.push({
        x: clamp(this.player.x + Math.cos(a) * dd, 100, CONFIG.world.width - 100),
        y: clamp(this.player.y + Math.sin(a) * dd, 100, CONFIG.world.height - 100),
        fake: true, life: CONFIG.run.shrineLife, kind: 'mimic', glow: this.randomRange(0, 6)
      });
      s.spawnedMimicWindow = s.shrineWindow;
    }
    if (this.random() < CONFIG.economy.freeMarkChance) {
      s.marks.push({ x: x + this.randomRange(-60, 60), y: y + this.randomRange(-60, 60), free: true, life: 50, opened: false });
    }
    this.logEvent('Sebuah Shrine muncul. Ikuti kompas.');
    this.ui.toast('SHRINE DETECTED · FOLLOW THE COMPASS', 'success');
  }

  openChest() {
    this.audio.play('coin');
    const relic = this.pick(RELICS.filter(r => !this.hasRelic(r.id) && (!r.character || r.character === this.character)));
    if (relic && this.relics.length < 3) {
      this.grantRelic(relic.id);
      this.ui.toast(`Relic ditemukan: ${relic.name}`, 'success');
      this.logEvent(`Chest: ${relic.name}.`);
    } else {
      this.s.runEmbers += 8;
      this.ui.toast('Chest: +8 Embers bonus.');
    }
  }

  spawnDirector(dt) {
    const s = this.s;
    s.spawnTimer -= dt;
    if (s.spawnTimer > 0) return;
    const active = s.enemies.filter(e => !e.dead && !e.boss).length;
    if (active < CONFIG.performance.maxEnemies) {
      const stage = s.stage;
      let weights;
      if (stage === 1) weights = [['thrall', 55], ['hound', 20], ['archer', 10], ['bloat', 8], ['hexcaller', 7]];
      else if (stage === 2) weights = [['thrall', 35], ['hound', 22], ['archer', 17], ['shield', 10], ['hexcaller', 8], ['bloat', 8]];
      else if (stage === 3) weights = [['thrall', 20], ['hound', 18], ['archer', 16], ['shield', 14], ['hexcaller', 12], ['bloat', 10], ['wraith', 10]];
      else weights = [['thrall', 12], ['hound', 17], ['archer', 15], ['shield', 14], ['hexcaller', 12], ['bloat', 12], ['wraith', 13], ['brute', 5]];
      const total = weights.reduce((a, b) => a + b[1], 0);
      let r = this.random() * total;
      let type = weights[0][0];
      for (const [t, w] of weights) { r -= w; if (r <= 0) { type = t; break; } }
      this.spawnEnemy(type);
      if (stage >= 3 && this.random() < 0.13 && active < CONFIG.performance.maxEnemies - 4) {
        this.spawnEnemy(this.pick(['hound', 'archer', 'bloat']));
      }
    }
    s.spawnTimer = Math.max(0.2, 1.08 - s.time / 2200) * this.randomRange(0.65, 1.2) * (s.pacts.includes('endless-hunt') ? 0.82 : 1);
  }

  dodge() {
    if (this.mode !== 'playing' || !this.player) return;
    const p = this.player;
    const cost = this.dodgeCost();
    if (p.dodgeCd > 0 || p.stamina < cost) {
      this.audio.play('error');
      this.ui.toast(p.stamina < cost ? 'Stamina tidak cukup.' : 'Dodge cooldown.');
      return;
    }
    let dx = (this.actionDown('right') || this.keys.arrowright ? 1 : 0) - (this.actionDown('left') || this.keys.arrowleft ? 1 : 0);
    let dy = (this.actionDown('down') || this.keys.arrowdown ? 1 : 0) - (this.actionDown('up') || this.keys.arrowup ? 1 : 0);
    if (this.touch.active) { dx = this.touch.x; dy = this.touch.y; }
    if (!dx && !dy) { const m = this.worldMouse(); dx = m.x - p.x; dy = m.y - p.y; }
    const n = normalize(dx, dy);
    p.stamina -= cost;
    p.dodgeCd = 0.72;
    p.dodgeTime = CONFIG.combat.dodgeDuration;
    p.invuln = CONFIG.combat.dodgeIFrames;
    p.dodgeVX = n.x * 470;
    p.dodgeVY = n.y * 470;
    p.dodgeId++;
    p.perfectTriggered = false;
    p.dodgeElapsed = 0;
    this.audio.play('dodge');
    this.addParticle(p.x, p.y, '#9bdcf0', 8, 3, 100);
  }

  perfectDodge(attacker) {
    const p = this.player;
    if (p.perfectTriggered) return;
    p.perfectTriggered = true;
    this.s.perfectDodges++;
    this.hitstop = 0.045;
    this.audio.play('perfect');
    this.floatText(p.x, p.y - 25, 'PERFECT DODGE', '#ffe59a');
    this.addParticle(p.x, p.y, '#f5d78c', 15, 4, 210);
    p.stamina = Math.min(p.maxStamina, p.stamina + 20);
    p.skillCd[1] = Math.max(0, p.skillCd[1] - 1.5);
    if (this.character === 'Duelist' || this.hasRelic('riposte')) {
      const target = attacker && !attacker.dead
        ? attacker
        : this.s.enemies.filter(e => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 155).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      if (target) {
        const dealt = this.damageEnemy(target, p.damage * 1.45, 'riposte', true);
        this.applyBleed(target);
        this.floatText(target.x, target.y - 18, `RIPOSTE ${Math.round(dealt)}`, '#f1d190');
        target.stun = Math.max(target.stun || 0, 0.22);
      }
      p.stamina = Math.min(p.maxStamina, p.stamina + 10);
      p.skillCd[1] = Math.max(0, p.skillCd[1] - 1.5);
    }
  }

  useSkill(slot) {
    if (this.mode !== 'playing') return;
    const p = this.player;
    if (p.skillCd[slot] > 0 || this.s.curses.silenced === slot) { this.audio.play('error'); return; }
    if ((slot === 3 && this.level < 5) || (slot === 4 && this.level < 10)) {
      this.ui.toast(`Skill ${slot} terbuka pada level ${slot === 3 ? 5 : 10}.`);
      return;
    }
    const cd = base => base * (this.s.pacts.includes('hollow-breath') ? 1.2 : 1);
    const target = this.selectTarget(620);
    const dash = (length, mult, status, guard = 0) => {
      let dx = (this.actionDown('right') || this.keys.arrowright ? 1 : 0) - (this.actionDown('left') || this.keys.arrowleft ? 1 : 0);
      let dy = (this.actionDown('down') || this.keys.arrowdown ? 1 : 0) - (this.actionDown('up') || this.keys.arrowup ? 1 : 0);
      if (this.touch.active) { dx = this.touch.x; dy = this.touch.y; }
      if (!dx && !dy) { const m = this.worldMouse(); dx = m.x - p.x; dy = m.y - p.y; }
      const n = normalize(dx, dy);
      const from = { x: p.x, y: p.y };
      const to = { x: clamp(p.x + n.x * length, 30, CONFIG.world.width - 30), y: clamp(p.y + n.y * length, 30, CONFIG.world.height - 30) };
      p.dashFrom = from; p.dashTo = to; p.dashHitIds = [];
      p.dashAttack = length / 770; p.dashDamageMultiplier = mult; p.dashStatus = status;
      p.dashVX = n.x * 770; p.dashVY = n.y * 770;
      p.invuln = Math.max(p.invuln, 0.17);
      if (guard) p.guardTimer = Math.max(p.guardTimer || 0, guard);
      this.audio.play('dodge');
      this.addParticle(p.x, p.y, this.character === 'Hexer' ? '#a986d2' : this.character === 'Warden' ? '#a8c4c8' : '#9bdcf0', 12, 3, 120);
    };

    if (this.character === 'Tinkerer') {
      if (slot === 1) { p.turretTimer = 9 + (p.turretDurationBonus || 0); p.turretCd = 0.1; p.turretPower = p.turretPermanent || 1; p.skillCd[1] = cd(8); this.addParticle(p.x, p.y, '#d7b36f', 14, 4, 130); this.logEvent('Clockwork turret deployed.'); }
      else if (slot === 2) { const t = target || { x: p.x + p.aimX * 170, y: p.y + p.aimY * 170 }; this.friendlyExplosion(t.x, t.y, 115, p.damage * 2.0, '#d7a85f'); p.skillCd[2] = cd(13); this.logEvent('Scrap Bomb meledak.'); }
      else if (slot === 3) { const heal = p.maxHp * 0.2; p.hp = Math.min(p.maxHp, p.hp + heal); p.gaiaShield = Math.min(40, (p.gaiaShield || 0) + 18); p.skillCd[3] = cd(20); this.audio.play('coin'); this.floatText(p.x, p.y - 24, `+${Math.round(heal)} HP`, '#94d2a0'); this.logEvent('Repair Drone memulihkan armor dan HP.'); }
      else if (slot === 4) { p.turretTimer = 14 + (p.turretDurationBonus || 0); p.turretCd = 0.05; p.turretPower = 1.8 * (p.turretPermanent || 1); p.skillCd[4] = cd(65); this.addParticle(p.x, p.y, '#f0d18b', 28, 5, 170); this.logEvent('Turret overclocked.'); }
      this.updateHUD(); return;
    }

    if (this.character === 'Warden') {
      if (slot === 1) { dash(135, 1.75, 'none', 1.1); p.skillCd[1] = cd(7); this.logEvent('Bastion Charge: shield-first advance.'); }
      else if (slot === 2) { p.gaiaShield = Math.min(50, (p.gaiaShield || 0) + 32); for (const e of this.s.enemies) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (!e.dead && d < 135) { e.knock = 0.55; e.stun = Math.max(e.stun || 0, 0.35); } } p.skillCd[2] = cd(14); this.audio.play('shield'); this.addParticle(p.x, p.y, '#9fc2c7', 24, 4, 140); this.logEvent('Aegis Pulse activated.'); }
      else if (slot === 3) { for (const e of this.s.enemies) { if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 260) { e.buffed = 0; e.attackCd = Math.max(e.attackCd, 1.4); e.slow = Math.max(e.slow, 2.5); e.stun = Math.max(e.stun || 0, 0.55); } } p.skillCd[3] = cd(18); this.logEvent('Iron Quake interrupts the horde.'); }
      else if (slot === 4) { const heal = p.maxHp * 0.22; p.hp = Math.min(p.maxHp, p.hp + heal); p.guardTimer = 5; p.skillCd[4] = cd(70); this.audio.play('perfect'); this.floatText(p.x, p.y - 24, `LAST STAND +${Math.round(heal)}`, '#b4d5d7'); this.logEvent('Last Stand: five seconds of reinforced defense.'); }
      this.updateHUD(); return;
    }

    if (this.character === 'Hexer') {
      if (slot === 1) { dash(158, 1.3, 'curse'); p.skillCd[1] = cd(7); this.logEvent('Umbral Step leaves a curse trail.'); }
      else if (slot === 2) { const targets = this.s.enemies.filter(e => !e.dead).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 3); for (const e of targets) this.fireAt(e, p.damage * 1.5, 'curse', true); p.skillCd[2] = cd(12); this.logEvent('Soul Lance seeks three souls.'); }
      else if (slot === 3) { for (const e of this.s.enemies) { if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 280) { e.cursed = Math.max(e.cursed || 0, 5); e.slow = Math.max(e.slow, 2); this.damageEnemy(e, p.damage * 0.75, 'curse'); } } p.skillCd[3] = cd(17); this.audio.play('curse'); this.logEvent('Grave Hex marks nearby enemies.'); }
      else if (slot === 4) { for (const e of [...this.s.enemies]) { if (e.dead || Math.hypot(e.x - p.x, e.y - p.y) > 440) continue; const marked = e.cursed > 0 || e.bleed > 0; if (!e.boss && e.hp / e.maxHp < (marked ? 0.42 : 0.25)) { this.damageEnemy(e, 9999, 'execution'); this.floatText(e.x, e.y, 'SOUL HARVEST', '#c8a3e8'); } else this.damageEnemy(e, p.damage * (marked ? 4.2 : 2.6), 'curse', true); } p.skillCd[4] = cd(58); this.audio.play('perfect'); this.logEvent('Soul Harvest tears through marked enemies.'); }
      this.updateHUD(); return;
    }

    if (slot === 1) { dash(170, 2.0, 'bleed'); p.skillCd[1] = cd(6); this.logEvent('Dash Strike used.'); }
    else if (slot === 2) { p.quickdrawQueue = 6; p.quickdrawTimer = 0; p.skillCd[2] = cd(10); this.audio.play('fire'); this.logEvent('Quickdraw: six rapid shots.'); }
    else if (slot === 3) { p.smokeTimer = 0.5; for (const e of this.s.enemies) { if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 190) { e.slow = Math.max(e.slow, 4.5); e.blind = Math.max(e.blind, 3); e.stun = Math.max(e.stun, 0.35); } } p.skillCd[3] = cd(14); this.addParticle(p.x, p.y, '#a7a9b8', 40, 5, 170); this.logEvent('Smoke Bomb controls nearby enemies.'); }
    else if (slot === 4) { for (const e of [...this.s.enemies]) { if (e.dead || Math.hypot(e.x - p.x, e.y - p.y) >= 440) continue; if (!e.boss && e.hp / e.maxHp < 0.24) { this.damageEnemy(e, 9999, 'execution'); this.floatText(e.x, e.y, 'EXECUTED', '#f4d68e'); } else this.damageEnemy(e, p.damage * 2.8, 'execution', true); } p.skillCd[4] = cd(60); this.logEvent('Dead Man’s Hand released.'); this.audio.play('perfect'); }
    this.updateHUD();
  }

  friendlyExplosion(x, y, r, damage, color = '#d7a85f') {
    this.audio.play('explode');
    this.addParticle(x, y, color, 30, 6, 200);
    this.shake = Math.max(this.shake, 3);
    for (const e of this.s.enemies) {
      const d = Math.hypot(e.x - x, e.y - y);
      if (!e.dead && d < r + e.r) {
        this.damageEnemy(e, damage * (1 - (d / (r + e.r)) * 0.35), 'explosion', true);
        const n = normalize(e.x - x, e.y - y);
        e.x += n.x * 10; e.y += n.y * 10;
        e.stun = Math.max(e.stun || 0, 0.25);
      }
    }
  }

  updatePlayer(dt) {
    const p = this.player;
    for (const k of Object.keys(p.skillCd)) p.skillCd[k] = Math.max(0, p.skillCd[k] - dt);
    p.dodgeCd = Math.max(0, p.dodgeCd - dt);
    p.dodgeTime = Math.max(0, p.dodgeTime - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.guardTimer = Math.max(0, (p.guardTimer || 0) - dt);
    p.smokeTimer = Math.max(0, (p.smokeTimer || 0) - dt);
    p.stamina = Math.min(p.maxStamina, p.stamina + p.staRegen * dt);

    let mx = (this.actionDown('right') || this.keys.arrowright ? 1 : 0) - (this.actionDown('left') || this.keys.arrowleft ? 1 : 0);
    let my = (this.actionDown('down') || this.keys.arrowdown ? 1 : 0) - (this.actionDown('up') || this.keys.arrowup ? 1 : 0);
    const pad = navigator.getGamepads?.()[0];
    if (pad) {
      if (Math.hypot(pad.axes[0] || 0, pad.axes[1] || 0) > 0.18) { mx = pad.axes[0]; my = pad.axes[1]; }
      const pressed = i => !!pad.buttons[i]?.pressed;
      const prev = this.padPrev || {};
      if (pressed(0) && !prev.dodge) this.dodge();
      if (pressed(1) && !prev.skill1) this.useSkill(1);
      if (pressed(2) && !prev.skill2) this.useSkill(2);
      if (pressed(3) && !prev.skill3) this.useSkill(3);
      if (pressed(4) && !prev.skill4) this.useSkill(4);
      if (pressed(9) && !prev.pause && this.mode === 'playing') this.pause();
      this.padInteract = pressed(5);
      this.padPrev = { dodge: pressed(0), skill1: pressed(1), skill2: pressed(2), skill3: pressed(3), skill4: pressed(4), pause: pressed(9) };
    } else this.padInteract = false;

    if (this.touch.active) { mx = this.touch.x; my = this.touch.y; }
    this.eHeld = this.actionDown('interact') || !!this.padInteract || !!this.touchInteract;
    const hasMove = Math.hypot(mx, my) > 0.05;
    const n = hasMove ? normalize(mx, my) : { x: 0, y: 0 };
    if (hasMove) { p.moveX = n.x; p.moveY = n.y; p.aimX = n.x; p.aimY = n.y; }
    if (this.mouse.active) {
      const m = this.worldMouse();
      const a = normalize(m.x - p.x, m.y - p.y);
      p.aimX = a.x; p.aimY = a.y;
    }

    let vx = 0, vy = 0;
    if (p.dodgeTime > 0) { vx = p.dodgeVX; vy = p.dodgeVY; p.dodgeElapsed = (p.dodgeElapsed || 0) + dt; }
    else if (p.dashAttack > 0) { vx = p.dashVX; vy = p.dashVY; p.dashAttack -= dt; }
    else { vx = n.x * p.speed; vy = n.y * p.speed; }

    const oldX = p.x, oldY = p.y;
    p.x = clamp(p.x + vx * dt, 30, CONFIG.world.width - 30);
    p.y = clamp(p.y + vy * dt, 30, CONFIG.world.height - 30);

    if (p.dashFrom && p.dashTo) {
      for (const e of this.s.enemies) {
        if (e.dead) continue;
        if (!p.dashHitIds.includes(e.id) && segmentCircle(oldX, oldY, p.x, p.y, e.x, e.y, e.r + p.r + 12)) {
          p.dashHitIds.push(e.id);
          this.damageEnemy(e, p.damage * (p.dashDamageMultiplier || 2.0), 'dash', true);
          if (p.dashStatus === 'curse') e.cursed = Math.max(e.cursed || 0, 3.5);
          else if (p.dashStatus === 'bleed') this.applyBleed(e);
          if (this.character === 'Warden') e.knock = 0.5;
        }
      }
      if (p.dashAttack <= 0) {
        for (const e of this.s.enemies) {
          if (!e.dead && !p.dashHitIds.includes(e.id) && Math.hypot(e.x - p.x, e.y - p.y) < e.r + 36) {
            p.dashHitIds.push(e.id);
            this.damageEnemy(e, p.damage * (p.dashDamageMultiplier || 1.5), 'dash', true);
            if (p.dashStatus === 'curse') e.cursed = Math.max(e.cursed || 0, 3.5);
            else if (p.dashStatus === 'bleed') this.applyBleed(e);
            if (this.character === 'Warden') e.knock = 0.5;
          }
        }
        p.dashFrom = null; p.dashTo = null; p.dashHitIds = [];
      }
    }

    p.fireCd -= dt;
    if (p.fireCd <= 0) {
      const target = this.selectTarget(this.character === 'Warden' ? 88 : 520);
      if (target) {
        if (this.character === 'Warden') {
          this.damageEnemy(target, p.damage * 1.25, 'warden', true);
          this.addParticle(target.x, target.y, '#c5c8c9', 5, 3, 80);
        } else {
          this.fireAt(target, p.damage * (this.character === 'Hexer' ? 1.08 : 1), this.character === 'Hexer' ? 'curse' : 'bullet');
        }
        p.fireCd = p.attackRate;
      }
    }

    p.daggerCd -= dt;
    const close = this.s.enemies.filter(e => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < p.r + e.r + 10).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (close && p.daggerCd <= 0) {
      const dmg = p.damage * 0.9 + 3;
      this.damageEnemy(close, dmg, 'dagger', true);
      this.applyBleed(close);
      p.daggerCd = 0.45;
      this.audio.play('dagger');
      this.addParticle(close.x, close.y, '#e8edf1', 4, 2, 90);
    }

    if (p.quickdrawQueue > 0) {
      p.quickdrawTimer -= dt;
      if (p.quickdrawTimer <= 0) {
        const target = this.selectTarget(650);
        if (target) {
          this.fireAt(target, p.damage * 1.05, 'quickdraw', true);
          p.quickdrawQueue--;
          p.quickdrawTimer = 0.085;
        } else p.quickdrawQueue = 0;
      }
    }

    if (p.turretTimer > 0) {
      p.turretTimer -= dt;
      p.turretCd -= dt;
      if (p.turretCd <= 0) {
        const t = this.selectTarget(420);
        if (t) { this.fireAt(t, p.damage * 0.55 * (p.turretPower || 1), 'turret'); p.turretCd = 0.5; }
      }
      if (p.turretTimer <= 0) p.turretPower = 1;
    }

    if (this.character === 'Warden' && p.hp < p.maxHp && this.random() < dt * 0.08) {
      p.hp = Math.min(p.maxHp, p.hp + 0.2);
    }
  }

  selectTarget(range) {
    const p = this.player;
    let best = null;
    let bestScore = Infinity;
    for (const e of this.s.enemies) {
      if (e.dead || (e.frozen > 0 && e.boss)) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d > range) continue;
      const threat = e.boss ? -180 : e.type === 'archer' ? -25 : e.type === 'hexcaller' ? -45 : e.elite ? -35 : 0;
      const health = 1 - e.hp / e.maxHp;
      const score = d + threat + health * 28 + (e.blind > 0 ? 80 : 0);
      if (score < bestScore) { best = e; bestScore = score; }
    }
    return best;
  }

  spawnPlayerShot(data) {
    if (this.s.playerShots.length >= CONFIG.performance.maxProjectiles) return;
    const obj = this.playerShotPool.pop() || {};
    Object.assign(obj, data);
    this.s.playerShots.push(obj);
  }

  spawnEnemyProjectile(data) {
    if (this.s.enemyShots.length >= CONFIG.performance.maxProjectiles) return;
    const obj = this.enemyShotPool.pop() || {};
    Object.assign(obj, data);
    this.s.enemyShots.push(obj);
  }

  fireAt(target, damage, kind = 'bullet', critical = false) {
    const p = this.player;
    const n = normalize(target.x - p.x, target.y - p.y);
    const speed = this.character === 'Tinkerer' ? 790 : 680;
    this.spawnPlayerShot({
      x: p.x + n.x * 13, y: p.y + n.y * 13,
      px: p.x + n.x * 13, py: p.y + n.y * 13,
      vx: n.x * speed, vy: n.y * speed,
      life: 1.25, damage, kind,
      r: kind === 'quickdraw' ? 3.5 : 3,
      color: kind === 'curse' ? '#b69ce1' : kind === 'turret' ? '#e1b774' : '#f3d7a3',
      critical
    });
    this.audio.play('fire');
  }

  updateSpirits(dt) {
    const p = this.player, s = this.s;
    p.gaiaShield = Math.max(0, (p.gaiaShield || 0) - dt * 0.8);

    if (s.spirits.Ifrit) {
      const lv = s.spirits.Ifrit;
      p.ifritCd -= dt;
      const cd = Math.max(8, 20 - (lv - 1) * 1.3) * (this.relicEffect('fire') ? 0.9 : 1);
      if (p.ifritCd <= 0) {
        const targets = s.enemies.filter(e => !e.dead).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 3);
        if (targets.length) {
          const t = targets[0], n = normalize(t.x - p.x, t.y - p.y), base = Math.atan2(n.y, n.x);
          for (let i = -(lv >= 10 ? 2 : 1); i <= (lv >= 10 ? 2 : 1); i++) {
            const a = base + i * 0.23;
            this.spawnPlayerShot({ x: p.x, y: p.y, px: p.x, py: p.y, vx: Math.cos(a) * 350, vy: Math.sin(a) * 350, life: 1.5, damage: 10 + lv * 2, kind: 'fire', r: 5, color: '#f18a4d' });
          }
          p.ifritCd = cd;
          this.addParticle(p.x, p.y, '#f18a4d', 8, 4, 120);
        }
      }
    }

    if (s.spirits.Boreas) {
      const lv = s.spirits.Boreas;
      p.boreasPulse -= dt;
      if (p.boreasPulse <= 0) {
        const width = lv >= 10 ? 1100 : 48 + (lv - 1) * 36;
        for (const e of s.enemies) {
          if (!e.dead && Math.abs(e.x - p.x) < width / 2 + e.r) {
            e.cold = (e.cold || 0) + 1;
            e.slow = Math.max(e.slow, 0.7 + lv * 0.035);
            if (e.cold >= Math.max(3, 5 - (this.relicEffect('ice') ? 1 : 0)) && !e.boss) {
              e.frozen = 1.05;
              e.cold = 0;
              this.floatText(e.x, e.y - 14, 'FROZEN', '#9ce9ff');
              this.audio.play('ice');
            }
            if (e.boss) e.cold = Math.min(3, e.cold);
          }
        }
        p.boreasPulse = 0.55;
      }
    }

    if (s.spirits.Raijin) {
      const lv = s.spirits.Raijin;
      p.raijinCd -= dt;
      if (p.raijinCd <= 0 && s.enemies.some(e => !e.dead)) {
        const pool = s.enemies.filter(e => !e.dead);
        const target = this.pick(pool);
        const chain = [target];
        const synergy = this.spirits.Gaia ? 1 : 0;
        const maxJumps = Math.min(6, 1 + Math.floor(lv / 2) + (this.relicEffect('lightning') ? 1 : 0) + synergy);
        for (let j = 1; j < maxJumps; j++) {
          const prev = chain.at(-1);
          let next = null, bd = 155 + (synergy ? 40 : 0);
          for (const e of pool) {
            if (chain.includes(e)) continue;
            const d = Math.hypot(e.x - prev.x, e.y - prev.y);
            if (d < bd) { bd = d; next = e; }
          }
          if (next) chain.push(next);
          else break;
        }
        chain.forEach(e => {
          this.damageEnemy(e, 14 + lv * 4.5, 'lightning');
          this.applyBurn(e, 1.2);
          this.addParticle(e.x, e.y, '#f2df84', 10, 4, 160);
        });
        this.audio.play('lightning');
        p.raijinCd = Math.max(1.8, 5.2 - lv * 0.28);
      }
    }

    if (s.spirits.Gaia) {
      const lv = s.spirits.Gaia;
      const count = 2 + (lv >= 4 ? 1 : 0) + (lv >= 7 ? 1 : 0) + (lv >= 10 ? 1 : 0);
      p.gaiaAngle += dt * (1.4 + lv * 0.12);
      for (const e of s.enemies) {
        if (e.dead) continue;
        for (let i = 0; i < count; i++) {
          const a = p.gaiaAngle + (i * Math.PI * 2) / count;
          const gx = p.x + Math.cos(a) * 54;
          const gy = p.y + Math.sin(a) * 54;
          if (Math.hypot(e.x - gx, e.y - gy) < e.r + 9 && (e.gaiaHit || 0) <= 0) {
            this.damageEnemy(e, 5 + lv * 1.7, 'gaia');
            e.knock = 0.18;
            e.gaiaHit = 0.42;
            this.addParticle(gx, gy, '#a8c996', 4, 3, 100);
          }
        }
      }
    }
  }

  updateEnemies(dt) {
    const p = this.player, s = this.s;
    for (const e of s.enemies) {
      if (e.dead) continue;
      e.attackCd = Math.max(0, e.attackCd - dt);
      e.cursed = Math.max(0, (e.cursed || 0) - dt);
      e.hitFlash = Math.max(0, (e.hitFlash || 0) - dt);
      if (e.huntedTime > 0) {
        e.huntedTime = Math.max(0, e.huntedTime - dt);
        if (e.huntedTime === 0 && e.hunted) {
          e.hunted = false;
          e.speed /= 1.18;
          this.floatText(e.x, e.y - 18, 'HUNT ENDS', '#d8c38a');
        }
      }
      e.bleed = Math.max(0, e.bleed - dt);
      e.burn = Math.max(0, (e.burn || 0) - dt);
      e.slow = Math.max(0, (e.slow || 0) - dt);
      e.frozen = Math.max(0, (e.frozen || 0) - dt);
      e.blind = Math.max(0, (e.blind || 0) - dt);
      e.stun = Math.max(0, (e.stun || 0) - dt);
      e.knock = Math.max(0, (e.knock || 0) - dt);
      e.gaiaHit = Math.max(0, (e.gaiaHit || 0) - dt);
      if (e.bleed <= 0) e.bleedStacks = 0;
      if (e.burn <= 0) e.burnTick = 0;

      if (e.bleed > 0) {
        e.bleedTick -= dt;
        if (e.bleedTick <= 0) {
          this.damageEnemy(e, CONFIG.combat.bleedDamage * Math.max(1, e.bleedStacks) * (this.s.bleedBonus || 1), 'bleed');
          e.bleedTick = CONFIG.combat.bleedInterval;
          this.addParticle(e.x, e.y, '#dc5b65', 2, 2, 40);
        }
      }
      if (e.burn > 0) {
        e.burnTick -= dt;
        if (e.burnTick <= 0) {
          this.damageEnemy(e, CONFIG.combat.burnDamage, 'fire');
          e.burnTick = CONFIG.combat.burnInterval;
          this.addParticle(e.x, e.y, '#ee9a4d', 2, 2, 45);
        }
      }
      if (e.dead || e.frozen > 0 || e.stun > 0) continue;
      if (e.regen) e.hp = Math.min(e.maxHp, e.hp + e.regen * dt);

      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, n = { x: dx / d, y: dy / d };
      if (e.type === 'shield') {
        const targetA = Math.atan2(n.y, n.x);
        e.facingAngle = (e.facingAngle ?? targetA) + clamp(angleDiff(targetA, e.facingAngle ?? targetA), -1.75 * dt, 1.75 * dt);
        e.faceX = Math.cos(e.facingAngle);
        e.faceY = Math.sin(e.facingAngle);
      } else { e.faceX = n.x; e.faceY = n.y; }
      e.shielding = e.type === 'shield' || (e.boss && e.affixes?.includes('Armored'));

      const speed = e.speed * (e.slow > 0 ? 0.55 : 1) * (e.buffed > 0 ? 1.15 : 1);
      if (e.type === 'wraith') { e.phaseTimer -= dt; if (e.phaseTimer <= 0) { e.phase = 1 - e.phase; e.phaseTimer = e.phase ? 1.05 : 2.0; } }
      if (e.type === 'hexcaller') {
        for (const ally of s.enemies) {
          if (ally !== e && !ally.dead && Math.hypot(ally.x - e.x, ally.y - e.y) < 145) ally.buffed = 0.3;
        }
      }
      e.buffed = Math.max(0, (e.buffed || 0) - dt);

      if (e.mode === 'windup') { e.timer -= dt; if (e.timer <= 0) this.executeEnemyAttack(e); continue; }
      if (e.mode === 'attack') {
        e.timer -= dt;
        if (e.type === 'hound') {
          e.x += e.vx * dt; e.y += e.vy * dt;
          const hit = Math.hypot(p.x - e.x, p.y - e.y) < p.r + e.r + 7;
          if (hit && !e.chargeHit) { e.chargeHit = true; this.enemyHitPlayer(e, e.damage, 'Bonehound charge'); }
        }
        if (e.timer <= 0) { e.mode = 'recovery'; e.timer = e.recovery; }
        continue;
      }
      if (e.mode === 'recovery') { e.timer -= dt; if (e.timer <= 0) e.mode = 'chase'; continue; }

      if (e.type === 'bloat' && d < 48) { e.mode = 'windup'; e.timer = 0.9; e.attackLabel = 'EXPLODE'; continue; }
      if (e.type === 'hound' && d < e.range && e.attackCd <= 0) { e.mode = 'windup'; e.timer = e.windup; e.attackLabel = 'CHARGE'; e.attackCd = 2.2; continue; }
      if (e.type === 'archer' && d < 360 && d > 110 && e.attackCd <= 0) { e.mode = 'windup'; e.timer = e.windup; e.attackLabel = 'AIM'; e.attackCd = 1.8; continue; }
      if (e.type === 'hexcaller' && e.attackCd <= 0) { e.mode = 'windup'; e.timer = 0.7; e.attackLabel = 'HEX'; e.attackCd = 4.5; continue; }
      if (e.type === 'brute' && d < e.range && e.attackCd <= 0) { e.mode = 'windup'; e.timer = e.windup; e.attackLabel = 'GROUND SLAM'; e.attackCd = 3.0; continue; }
      if (e.boss && d < 180 && e.attackCd <= 0) { e.mode = 'windup'; e.timer = 1.0; e.attackLabel = 'BOSS ATTACK'; e.attackCd = 2.3 + this.random() * 0.5; continue; }
      if (e.type === 'shield' && d < e.range && e.attackCd <= 0) { e.mode = 'windup'; e.timer = e.windup; e.attackLabel = 'SHIELD BASH'; e.attackCd = 2.5; continue; }
      if (e.behavior === 'melee' && d < e.range && e.attackCd <= 0) { e.mode = 'windup'; e.timer = e.windup; e.attackCd = 1.5; continue; }
      if (e.type === 'wraith' && d < 48 && e.attackCd <= 0) { e.mode = 'windup'; e.timer = 0.45; e.attackCd = 1.7; e.attackLabel = 'PHASE STRIKE'; continue; }

      if (e.mode === 'chase') {
        let move = n;
        if (e.type === 'archer') { if (d < 145) move = { x: -n.x, y: -n.y }; else if (d < 230) move = { x: -n.y * 0.3, y: n.x * 0.3 }; }
        if (e.type === 'hexcaller' && d < 100) move = { x: -n.x, y: -n.y };
        e.x = clamp(e.x + move.x * speed * dt, 25, CONFIG.world.width - 25);
        e.y = clamp(e.y + move.y * speed * dt, 25, CONFIG.world.height - 25);
        if (e.knock > 0) {
          e.x = clamp(e.x - n.x * 120 * dt, 25, CONFIG.world.width - 25);
          e.y = clamp(e.y - n.y * 120 * dt, 25, CONFIG.world.height - 25);
        }
      }
    }
    s.enemies = s.enemies.filter(e => !e.dead);
  }

  executeEnemyAttack(e) {
    const p = this.player, s = this.s;
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    const n = normalize(p.x - e.x, p.y - e.y);
    if (e.type === 'archer') {
      if (e.blind > 0) { e.mode = 'recovery'; e.timer = e.recovery; return; }
      this.spawnEnemyShot(e.x, e.y, n.x * 275, n.y * 275, e.damage, 'arrow');
    } else if (e.type === 'hexcaller') {
      for (const ally of s.enemies) {
        if (ally !== e && !ally.dead && Math.hypot(ally.x - e.x, ally.y - e.y) < 190) ally.buffed = 4.5;
      }
      this.addParticle(e.x, e.y, '#9b78bd', 17, 5, 90);
    } else if (e.type === 'bloat') {
      this.explosion(e.x, e.y, 78, e.damage, e);
    } else if (e.type === 'hound') {
      e.mode = 'attack'; e.timer = 0.42; e.chargeHit = false;
      e.vx = n.x * 430; e.vy = n.y * 430;
      e.x += n.x * 6; e.y += n.y * 6;
    } else if (e.type === 'brute') {
      this.explosion(e.x, e.y, 125, e.damage, e, '#b97869');
    } else if (e.boss) {
      e.phase = (e.phase + 1) % 3;
      if (e.type === 'gravewarden') {
        if (e.phase === 0) this.explosion(e.x + n.x * 35, e.y + n.y * 35, 135, e.damage, e, '#d39b83');
        if (e.phase === 1) for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; this.spawnEnemyShot(e.x, e.y, Math.cos(a) * 190, Math.sin(a) * 190, e.damage * 0.65, 'shockwave'); }
        if (e.phase === 2) for (let i = 0; i < 3; i++) this.spawnEnemy('thrall');
      } else if (e.type === 'matriarch') {
        if (e.phase === 0) for (let i = -2; i <= 2; i++) { const a = Math.atan2(n.y, n.x) + i * 0.22; this.spawnEnemyShot(e.x, e.y, Math.cos(a) * 245, Math.sin(a) * 245, e.damage * 0.75, 'bone'); }
        if (e.phase === 1) { s.zones = s.zones || []; s.zones.push({ x: p.x, y: p.y, r: 90, life: 2.5, damage: e.damage * 0.55 }); }
        if (e.phase === 2) { this.spawnEnemy('hound'); this.spawnEnemy('hound'); }
      } else if (e.type === 'reaper') {
        if (e.phase === 0) this.explosion(e.x + n.x * 60, e.y + n.y * 60, 160, e.damage, e, '#c6c6ca');
        if (e.phase === 1) for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; this.spawnEnemyShot(e.x, e.y, Math.cos(a) * 220, Math.sin(a) * 220, e.damage * 0.55, 'dark'); }
        if (e.phase === 2) { s.zones = s.zones || []; s.zones.push({ x: p.x, y: p.y, r: 125, life: 3, damage: e.damage * 0.7 }); }
      }
    } else if (d < e.range + 35) {
      this.enemyHitPlayer(e, e.damage, e.attackLabel || e.name);
    }
    if (e.type === 'wraith' && d < 70) this.enemyHitPlayer(e, e.damage, e.name);
    if (e.boss && e.affixes?.includes('Cursed')) { s.zones = s.zones || []; s.zones.push({ x: p.x, y: p.y, r: 65, life: 2.3, damage: e.damage * 0.28 }); }
    e.mode = 'recovery';
    e.timer = e.recovery;
  }

  explosion(x, y, r, damage, source, color = '#da866f') {
    this.audio.play('explode');
    this.addParticle(x, y, color, 28, 6, 210);
    this.shake = Math.max(this.shake, 7);
    for (const e of this.s.enemies) {
      if (e !== source && !e.dead && Math.hypot(e.x - x, e.y - y) < r + e.r) this.damageEnemy(e, damage * 0.55, 'explosion');
    }
    if (Math.hypot(this.player.x - x, this.player.y - y) < r + this.player.r) {
      this.enemyHitPlayer(source, damage, (source?.name || 'Enemy') + ' explosion');
    }
  }

  spawnEnemyShot(x, y, vx, vy, damage, kind = 'arrow') {
    this.spawnEnemyProjectile({
      x, y, px: x, py: y, vx, vy, damage, life: 3,
      r: kind === 'shockwave' ? 5 : 4,
      kind,
      color: kind === 'dark' ? '#adaab1' : kind === 'bone' ? '#ddc8a8' : '#d18e75'
    });
  }

  computeMitigatedDamage(amount) {
    const p = this.player;
    let final = amount;
    if (this.character === 'Warden') final *= 0.78;
    if (this.s.damageReductionBonus) final *= 1 - this.s.damageReductionBonus;
    if (p.guardTimer > 0) final *= 0.35;
    if (this.s.pacts.includes('blood-tide')) final *= 1.2;
    if (this.relicEffect('guard')) final *= 0.92;
    if (p.gaiaShield > 0) {
      const blocked = Math.min(final, p.gaiaShield);
      p.gaiaShield -= blocked;
      final -= blocked;
    }
    return final;
  }

  enemyHitPlayer(enemy, damage, cause) {
    const p = this.player;
    if (p.invuln > 0) {
      if (p.dodgeTime > 0 && (p.dodgeElapsed || 0) <= CONFIG.combat.perfectDodgeWindow && !p.perfectTriggered) {
        if (enemy && typeof enemy.hp === 'number' && enemy.lastDodgedId !== p.dodgeId) enemy.lastDodgedId = p.dodgeId;
        this.perfectDodge(enemy && typeof enemy.hp === 'number' ? enemy : null);
      }
      return false;
    }
    let final = this.computeMitigatedDamage(damage);
    if (this.relicEffect('earth') && this.spirits.Gaia && enemy?.projectile) final *= 0.86;
    p.hp -= final;
    this.s.damageTaken += final;
    this.s.damageTakenLast = final;
    this.s.lastDeathCause = cause;
    this.shake = Math.max(this.shake, 4);
    this.audio.play('hit');
    this.floatText(p.x, p.y - 18, `-${Math.ceil(final)}`, '#f18489');
    this.addParticle(p.x, p.y, '#d75c65', 7, 3, 120);
    if (p.hp <= 0) { p.hp = 0; this.endRun('death', cause); }
    return true;
  }

  damagePlayer(amount, cause, ignoreInvuln = false) {
    if (!this.s || this.mode !== 'playing') return;
    const p = this.player;
    if (p.invuln > 0 && !ignoreInvuln) return;
    const dmg = this.computeMitigatedDamage(amount);
    p.hp -= dmg;
    this.s.damageTaken += dmg;
    this.s.damageTakenLast = dmg;
    this.s.lastDeathCause = cause;
    this.floatText(p.x, p.y - 20, `-${Math.ceil(dmg)}`, '#f18489');
    if (p.hp <= 0) { p.hp = 0; this.endRun('death', cause); }
  }

  updateProjectiles(dt) {
    const p = this.player, s = this.s;
    for (const b of s.playerShots) {
      b.px = b.x; b.py = b.y;
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const e of s.enemies) {
        if (e.dead) continue;
        if (segmentCircle(b.px, b.py, b.x, b.y, e.x, e.y, e.r + b.r)) {
          this.damageEnemy(e, b.damage, b.kind, b.critical);
          if (b.kind === 'fire' || b.kind === 'curse') this.applyBurn(e);
          if (b.kind === 'curse') e.cursed = Math.max(e.cursed || 0, 3.5);
          b.life = 0;
          this.addParticle(b.x, b.y, b.color, 3, 2, 60);
          break;
        }
      }
    }
    const livePlayerShots = [];
    for (const b of s.playerShots) {
      if (b.life > 0 && b.x > 0 && b.y > 0 && b.x < CONFIG.world.width && b.y < CONFIG.world.height) livePlayerShots.push(b);
      else if (this.playerShotPool.length < CONFIG.performance.maxProjectiles) this.playerShotPool.push(b);
    }
    s.playerShots = livePlayerShots;

    for (const b of s.enemyShots) {
      b.px = b.x; b.py = b.y;
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let blocked = false;
      if (this.spirits.Gaia) {
        const lv = this.spirits.Gaia;
        const count = 2 + (lv >= 4 ? 1 : 0) + (lv >= 7 ? 1 : 0) + (lv >= 10 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const a = p.gaiaAngle + (i * Math.PI * 2) / count;
          const gx = p.x + Math.cos(a) * 54, gy = p.y + Math.sin(a) * 54;
          if (segmentCircle(b.px, b.py, b.x, b.y, gx, gy, 10)) {
            blocked = true; b.life = 0;
            p.gaiaShield = Math.min(25, (p.gaiaShield || 0) + 1 + lv * 0.35);
            this.addParticle(gx, gy, '#a9c995', 4);
            break;
          }
        }
      }
      if (!blocked && segmentCircle(b.px, b.py, b.x, b.y, p.x, p.y, p.r + b.r)) {
        if (p.invuln > 0) {
          if (p.dodgeTime > 0 && (p.dodgeElapsed || 0) <= CONFIG.combat.perfectDodgeWindow) this.perfectDodge(null);
        } else this.enemyHitPlayer({ name: 'Projectile', kind: b.kind, projectile: true }, b.damage, b.kind);
        b.life = 0;
      }
    }
    const liveEnemyShots = [];
    for (const b of s.enemyShots) {
      if (b.life > 0 && b.x > 0 && b.y > 0 && b.x < CONFIG.world.width && b.y < CONFIG.world.height) liveEnemyShots.push(b);
      else if (this.enemyShotPool.length < CONFIG.performance.maxProjectiles) this.enemyShotPool.push(b);
    }
    s.enemyShots = liveEnemyShots;

    s.orbs = s.orbs.filter(o => {
      o.life -= dt;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < 125) { const n = normalize(p.x - o.x, p.y - o.y); o.x += n.x * 260 * dt; o.y += n.y * 260 * dt; }
      if (d < p.r + o.r + 9) { this.addXP(o.value); this.addParticle(p.x, p.y, '#eecb7f', 2); return false; }
      return o.life > 0;
    });

    if (s.zones) {
      for (const z of s.zones) {
        z.life -= dt;
        if (Math.hypot(p.x - z.x, p.y - z.y) < z.r && z.life > 0) {
          z.tick = (z.tick || 0) - dt;
          if (z.tick <= 0) { this.enemyHitPlayer({ name: 'Grave Zone' }, z.damage, 'Grave Zone'); z.tick = 0.5; }
        }
      }
      s.zones = s.zones.filter(z => z.life > 0);
    }

    const particleAlive = [];
    for (const a of s.particles) {
      a.x += a.vx * dt; a.y += a.vy * dt;
      a.vx *= 0.96; a.vy *= 0.96; a.life -= dt;
      if (a.life > 0) particleAlive.push(a);
      else if (this.particlePool.length < CONFIG.performance.maxParticles) this.particlePool.push(a);
    }
    s.particles = particleAlive;

    for (const t of s.texts) { t.y -= 22 * dt; t.life -= dt; }
    s.texts = s.texts.filter(t => t.life > 0);
  }

  updateInteraction(dt) {
    const p = this.player;
    let best = null, bestD = 54;
    for (const sh of this.s.shrines) { const d = Math.hypot(sh.x - p.x, sh.y - p.y); if (d < bestD) { best = { ...sh, ref: sh, kind: 'shrine' }; bestD = d; } }
    for (const mark of this.s.marks) { const d = Math.hypot(mark.x - p.x, mark.y - p.y); if (d < bestD) { best = { ...mark, ref: mark, kind: 'mark' }; bestD = d; } }
    if (this.s.portal && this.s.portal.active) { const d = Math.hypot(this.s.portal.x - p.x, this.s.portal.y - p.y); if (d < bestD) { best = { ...this.s.portal, ref: this.s.portal, kind: 'portal' }; bestD = d; } }
    this.interactionTarget = best;
    if (!this.eHeld || !best) { this.interactionProgress = 0; return; }
    if (best.kind === 'mark' || best.kind === 'portal') {
      this.interactionProgress += dt;
      if (this.interactionProgress >= 0.12) {
        this.interactionProgress = 0; this.eHeld = false;
        if (best.kind === 'mark') this.openMark(best.ref);
        else this.endRun('escape');
      }
      return;
    }
    this.interactionProgress += dt;
    if (best.fake && this.interactionProgress > 0.65) {
      this.ui.toast('Api shrine terasa dingin… ada sesuatu yang salah. Lepas E untuk membatalkan.', 'danger');
      this.shake = Math.max(this.shake, 1.5);
    }
    if (this.interactionProgress >= CONFIG.run.shrineHold) {
      this.interactionProgress = 0; this.eHeld = false;
      if (best.fake) {
        this.floatText(p.x, p.y - 26, 'MIMIC!', '#f28b91');
        this.audio.play('curse');
        this.endRun('mimic', 'Mimic Shrine');
      } else this.openShrine(best.ref);
    }
  }

  openShrine(shrine) {
    this.activeShrine = shrine;
    this.mode = 'shrine';
    this.ui.hudVisible(true);
    if (this.player.curseHpPenalty) {
      const restored = this.player.curseHpPenalty;
      this.player.maxHp += restored;
      this.player.curseHpPenalty = 0;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + restored);
    }
    this.s.curses.fatigue = false;
    this.s.curses.silenced = 0;
    this.s.curses.huntedTimer = 0;
    for (const enemy of this.s.enemies) { if (enemy.hunted) enemy.dead = true; }
    this.s.enemies = this.s.enemies.filter(e => !e.dead);

    const body = `<p>Api Shrine asli memudar dalam <b>${Math.ceil(shrine.life || 30)} detik</b>. Gunakan tempat ini untuk mengamankan progres, memperbaiki build, dan mempersiapkan tahap berikutnya.</p><div class="info-grid"><div class="info-tile"><span>ASCENDANT POINTS</span><b>${this.ap}</b></div><div class="info-tile"><span>SIGILS</span><b>${this.sigil}</b></div><div class="info-tile"><span>BANKED EMBERS</span><b>${this.s.bankedEmbers}</b></div></div><div class="modal-note">Banking mengonversi AP dan Sigil yang belum dipakai menjadi Embers run yang aman. Jika mati biasa, sisa yang belum dipakai hanya dikonversi 50%.</div><div class="modal-section-title">ASCENDANT UPGRADES · AP</div><div class="modal-list"><div class="row-card"><div><b>Vital Force · 2 AP</b><small>HP maksimum +10 dan pulihkan 10 HP.</small></div><button data-shrine="hp" ${this.ap < 2 ? 'disabled' : ''}>BUY</button></div><div class="row-card"><div><b>Weapon Memory · 2 AP</b><small>Damage dasar +8% untuk sisa run.</small></div><button data-shrine="damage" ${this.ap < 2 ? 'disabled' : ''}>BUY</button></div><div class="row-card"><div><b>Deep Reservoir · 2 AP</b><small>Stamina maksimum +15 dan regenerasi +1/detik.</small></div><button data-shrine="stamina" ${this.ap < 2 ? 'disabled' : ''}>BUY</button></div><div class="row-card"><div><b>Rest at Ash · 1 AP</b><small>Pulihkan 35% HP maksimum.</small></div><button data-shrine="rest" ${this.ap < 1 ? 'disabled' : ''}>BUY</button></div></div><div class="modal-section-title">CHARACTER SIGIL NODE · ${this.character.toUpperCase()}</div><div class="modal-list">${(SIGIL_NODES[this.character] || []).map(node => `<div class="row-card"><div><b>${node.name} · ${node.cost} Sigil</b><small>${node.description}</small></div><button data-node="${node.id}" ${this.sigil < node.cost || this.s.nodes?.[node.id] ? 'disabled' : ''}>${this.s.nodes?.[node.id] ? 'OWNED' : 'BUY'}</button></div>`).join('')}</div>`;
    this.ui.showModal({
      eyebrow: 'SANCTUARY · TRUE SHRINE',
      title: 'THE ALTAR OF ASH',
      body,
      actions: [
        { label: 'BANK AP + SIGIL', primary: true, onClick: () => this.bankAtShrine() },
        { label: 'SUSPEND RUN & KELUAR', onClick: () => this.suspendRun() },
        { label: 'TAKE A PACT', onClick: () => this.takeShrinePact() },
        { label: 'LANJUT BERTARUNG', onClick: () => { this.mode = 'playing'; this.ui.hideModal(); } }
      ],
      closeable: false,
      wide: true
    });
  }

  takeShrinePact() {
    if (this.s.pacts.length >= 2) { this.ui.toast('Maksimal dua Pact dalam satu run.'); return; }
    const options = PACT_DEFINITIONS.filter(x => !this.s.pacts.includes(x.id));
    this.ui.showModal({
      eyebrow: 'SHRINE PACT · OPTIONAL',
      title: 'ADD ANOTHER PRICE?',
      body: `<p>Ambil satu kutukan tambahan. Hadiah hanya berlaku pada Embers run yang belum di-bank. Maksimal dua Pact.</p><div class="modal-list">${options.map(o => `<div class="row-card"><div><b>${o.name}</b><small>${o.price}</small><small class="success-text">Embers multiplier bertambah ${Math.round((PACT_BONUSES[o.id] || 0) * 100)}%</small></div></div>`).join('')}</div>`,
      actions: [
        ...options.map(o => ({
          label: `ACCEPT ${o.name}`,
          onClick: () => {
            this.s.pacts.push(o.id);
            this.s.pactMultiplier += PACT_BONUSES[o.id] || 0;
            this.ui.toast(`${o.name} diterima.`, 'success');
            this.openShrine(this.activeShrine || { life: 30 });
          }
        })),
        { label: 'TOLAK & LANJUT', onClick: () => { this.mode = 'playing'; this.ui.hideModal(); } }
      ],
      closeable: false
    });
  }

  bankAtShrine() {
    const amount = this.ap + this.sigil;
    this.s.bankedEmbers += amount;
    this.s.ap = 0; this.s.sigil = 0;
    this.audio.play('coin');
    this.logEvent(`${amount} AP/Sigil diamankan sebagai Embers.`);
    this.mode = 'playing';
    this.ui.hideModal();
    this.ui.toast(`${amount} Embers berhasil diamankan.`, 'success');
    this.updateHUD();
  }

  buyShrineUpgrade(kind) {
    if (kind === 'hp' && this.ap >= 2) { this.s.ap -= 2; this.player.maxHp += 10; this.player.hp = Math.min(this.player.maxHp, this.player.hp + 10); }
    else if (kind === 'damage' && this.ap >= 2) { this.s.ap -= 2; this.player.damage *= 1.08; }
    else if (kind === 'stamina' && this.ap >= 2) { this.s.ap -= 2; this.player.maxStamina += 15; this.player.staRegen += 1; }
    else if (kind === 'rest' && this.ap >= 1) { this.s.ap -= 1; this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.player.maxHp * 0.35); }
    else return;
    this.audio.play('coin');
    this.openShrine(this.activeShrine || { life: 30 });
  }

  buySigilNode(kind) {
    this.s.nodes = this.s.nodes || {};
    const node = (SIGIL_NODES[this.character] || []).find(x => x.id === kind);
    if (!node || this.sigil < node.cost || this.s.nodes[kind]) return;
    this.s.sigil -= node.cost;
    this.s.nodes[kind] = true;
    const p = this.player;
    switch (node.effect) {
      case 'bleed': this.s.bleedBonus = (this.s.bleedBonus || 1) * 1.25; break;
      case 'step': p.maxStamina += 10; p.stamina = Math.min(p.maxStamina, p.stamina + 10); this.s.dodgeCostMultiplier = (this.s.dodgeCostMultiplier || 1) * 0.85; break;
      case 'guard': this.s.damageReductionBonus = (this.s.damageReductionBonus || 0) + 0.10; break;
      case 'iron': p.maxHp += 15; p.hp = Math.min(p.maxHp, p.hp + 15); this.s.ironMarchDamage = (this.s.ironMarchDamage || 1) * 1.08; break;
      case 'curse': this.s.curseBonus = (this.s.curseBonus || 1) * 1.2; break;
      case 'status': this.s.statusBonus = (this.s.statusBonus || 1) * 1.15; break;
      case 'turret': p.turretPermanent = (p.turretPermanent || 1) * 1.25; p.turretDurationBonus = (p.turretDurationBonus || 0) + 2; break;
      case 'salvage': this.s.salvage = true; break;
    }
    this.audio.play('coin');
    this.openShrine(this.activeShrine || { life: 30 });
  }

  suspendRun() {
    this.s.log = this.log.slice();
    this.save.suspend = JSON.parse(JSON.stringify(this.s));
    this.persist();
    this.mode = 'title';
    this.audio.stopMusic();
    this.ui.showModal({
      eyebrow: 'RUN SUSPENDED',
      title: 'EMBER SLEEP',
      body: `<p>Run disimpan pada keadaan Shrine ini. Save suspend hanya satu slot; memuatnya akan menghapus slot suspend agar reload tidak dapat dipakai untuk reroll keputusan.</p><div class="info-grid"><div class="info-tile"><span>TIME</span><b>${formatTime(this.s.time)}</b></div><div class="info-tile"><span>LEVEL</span><b>${this.s.level}</b></div><div class="info-tile"><span>AP + SIGIL</span><b>${this.s.ap + this.s.sigil}</b></div></div>`,
      actions: [
        { label: 'LANJUTKAN RUN', primary: true, onClick: () => { const snap = this.save.suspend; clearSuspend(this.save); this.startRun(this.character, snap); } },
        { label: 'MENU UTAMA', onClick: () => this.showTitle() }
      ],
      closeable: false
    });
  }

  openMark(mark) {
    if (mark.opened) return;
    mark.opened = true;
    this.activeMark = mark;
    this.mode = 'mark';
    this.audio.play('curse');
    if (mark.free) {
      const reward = this.randomRange(5, 9) | 0;
      this.s.runEmbers += reward;
      let relic = null;
      if (this.s.relics.length < 3 && this.random() < 0.3) {
        relic = this.pick(RELICS.filter(r => r.rarity === 'Common' && !this.hasRelic(r.id) && (!r.character || r.character === this.character)));
        if (relic) this.grantRelic(relic.id);
      }
      this.s.marks = this.s.marks.filter(m => m !== mark);
      this.logEvent(`Free Mark: +${reward} Embers${relic ? ` dan ${relic.name}` : ''}.`);
      this.activeMark = null;
      this.mode = 'playing';
      this.ui.hideModal();
      this.ui.toast(`Free Mark · +${reward} Embers${relic ? ` · ${relic.name}` : ''}`, 'success');
      return;
    }
    const offerCount = this.random() < 0.48 ? 2 : 1;
    const offers = [];
    for (let i = 0; i < offerCount; i++) {
      let price = this.pick(DEMON_PRICES);
      while (offers.some(o => o.price.id === price.id)) price = this.pick(DEMON_PRICES);
      offers.push({ price, reward: this.rollRelicReward() });
    }
    const pityDue = this.s.pity >= CONFIG.economy.markPityDeals;
    const body = `<p>Kontrak iblis tidak menyembunyikan harga. Hadiah dibuka setelah perjanjian disetujui. Mark ini akan menghilang setelah diaktifkan.</p><div class="modal-note">${pityDue ? 'PITY PROTECTION AKTIF · kontrak ini menjamin Relic Epic atau lebih tinggi.' : 'Hadiah: Relic Rare hingga Legendary · bonus Embers run. Setiap dua deal tanpa Epic, deal berikutnya dijamin Epic.'}</div><div class="choice-grid">${offers.map((o, i) => `<button class="choice-card" data-contract="${i}"><span class="choice-tag">DEMON CONTRACT · PRICE VISIBLE</span><strong>${o.price.name}</strong><small>${o.price.description}</small><span class="choice-foot">REWARD: RARE → LEGENDARY</span></button>`).join('')}</div>`;
    this.currentOffers = offers;
    this.currentPityDue = pityDue;
    this.ui.showModal({
      eyebrow: 'SUMMONING MARK · PACT',
      title: 'A DEAL WITH THE DEVIL',
      body,
      actions: [{ label: 'TOLAK PERJANJIAN', onClick: () => { this.s.marks = this.s.marks.filter(m => m !== mark); this.mode = 'playing'; this.ui.hideModal(); this.ui.toast('Kontrak ditolak.'); } }],
      closeable: false
    });
  }

  rollRelicReward() {
    const weights = [['Rare', 70], ['Epic', 25], ['Legendary', 5]];
    let r = this.random() * 100, rarity = 'Rare';
    for (const [k, w] of weights) { r -= w; if (r <= 0) { rarity = k; break; } }
    const eligible = RELICS.filter(x => !x.character || x.character === this.character);
    const pool = eligible.filter(x => x.rarity === rarity && !this.hasRelic(x.id));
    const fallback = eligible.filter(x => !this.hasRelic(x.id));
    return pool.length ? this.pick(pool) : this.pick(fallback.length ? fallback : RELICS);
  }

  acceptContract(index, offer, pityDue) {
    if (!offer) return;
    offer.price.apply(this);
    let reward = offer.reward;
    if (pityDue && reward.rarity !== 'Epic' && reward.rarity !== 'Legendary') {
      const rarePool = RELICS.filter(r => (r.rarity === 'Epic' || r.rarity === 'Legendary') && !this.hasRelic(r.id) && (!r.character || r.character === this.character));
      reward = rarePool.length ? this.pick(rarePool) : (RELICS.find(r => r.id === offer.reward.id) || offer.reward);
    }
    this.s.dealCount++;
    if (reward.rarity === 'Epic' || reward.rarity === 'Legendary') this.s.pity = 0;
    else this.s.pity++;
    if (this.relics.length < 3) this.grantRelic(reward.id);
    else this.s.pendingRelic = reward.id;
    const bonus = this.randomRange(14, 26) | 0;
    this.s.runEmbers += bonus;
    this.s.marks = this.s.marks.filter(m => m !== this.activeMark);
    this.mode = 'playing';
    this.ui.showModal({
      eyebrow: 'CONTRACT SEALED',
      title: 'THE PRICE IS PAID',
      body: `<p class="success-text">Perjanjian berhasil diselesaikan.</p><div class="info-grid"><div class="info-tile"><span>RELIC RECEIVED</span><b>${reward.name}</b></div><div class="info-tile"><span>RARITY</span><b>${reward.rarity}</b></div><div class="info-tile"><span>BONUS EMBERS</span><b>+${bonus}</b></div></div><div class="modal-note">Harga: ${offer.price.name}. ${offer.price.description}${this.relics.length >= 3 ? '<br/>Slot Relic penuh; pilih pengganti di panel berikutnya.' : ''}</div>`,
      actions: [{ label: this.s.pendingRelic ? 'KELOLA RELIC' : 'LANJUTKAN', primary: true, onClick: () => { if (this.s.pendingRelic) this.manageRelics(); else this.ui.hideModal(); } }],
      closeable: false
    });
    this.logEvent(`Deal: ${offer.price.name} → ${reward.name}.`);
  }

  manageRelics() {
    const pending = this.s.pendingRelic;
    if (!pending) return;
    const choices = this.relics.map((id, i) => {
      const r = this.relicData(id);
      return `<div class="row-card"><div><b>${r.name}</b><small>${r.description}</small></div><button data-replace="${i}">GANTI</button></div>`;
    }).join('');
    this.ui.showModal({
      eyebrow: 'RELIC SLOTS FULL',
      title: 'CHOOSE A RELIC TO REPLACE',
      body: `<p>Relic baru: <b>${this.relicData(pending)?.name}</b>. Pilih salah satu relic saat ini untuk diganti.</p><div class="modal-list">${choices}</div>`,
      actions: [{ label: 'SIMPAN SEBAGAI CADANGAN', onClick: () => { this.s.pendingRelic = null; this.ui.hideModal(); } }],
      closeable: false
    });
  }

  endRun(result = 'death', cause = 'Unknown') {
    if (this.mode === 'death' || this.mode === 'victory') return;
    const s = this.s;
    if (!s) return;
    this.mode = result === 'escape' || result === 'slay' ? 'victory' : 'death';
    this.audio.stopMusic();
    if (result === 'escape' || result === 'slay') this.audio.play('victory');

    const mult = result === 'mimic' ? CONFIG.economy.mimicDeath : (result === 'escape' || result === 'slay') ? CONFIG.economy.victory : CONFIG.economy.normalDeath;
    const converted = conversion(s.ap, s.sigil, mult);
    const pactBonus = Math.floor((s.runEmbers + (s.survivalEmbers || 0)) * ((s.pactMultiplier || 1) - 1));
    const slayBonus = result === 'slay' ? 100 : 0;
    const total = s.bankedEmbers + s.runEmbers + (s.survivalEmbers || 0) + converted + slayBonus + pactBonus;

    this.save.embers += total;
    this.save.stats.kills += s.kills;
    this.save.stats.bestTime = Math.max(this.save.stats.bestTime, s.time);
    if (result === 'escape' || result === 'slay') this.save.stats.wins++;
    this.save.stats.bosses += s.bossesDefeated;
    this.save.suspend = null;
    this.persist();

    const lines = `<div class="info-grid"><div class="info-tile"><span>SURVIVED</span><b>${formatTime(s.time)}</b></div><div class="info-tile"><span>FINAL LEVEL</span><b>${s.level}</b></div><div class="info-tile"><span>KILLS</span><b>${s.kills}</b></div><div class="info-tile"><span>DAMAGE DEALT</span><b>${Math.floor(s.damageDealt).toLocaleString('id-ID')}</b></div><div class="info-tile"><span>DAMAGE TAKEN</span><b>${Math.floor(s.damageTaken).toLocaleString('id-ID')}</b></div><div class="info-tile"><span>PERFECT DODGE</span><b>${s.perfectDodges}</b></div><div class="info-tile"><span>BOSSES</span><b>${s.bossesDefeated}</b></div><div class="info-tile"><span>RUN SEED</span><b>${s.runSeed}</b></div></div><div class="modal-columns"><div class="modal-box"><h3>EMBER LEDGER</h3><p>Banked: ${s.bankedEmbers}<br/>Run rewards + deals: ${s.runEmbers}<br/>Survival floor: ${s.survivalEmbers || 0}<br/>AP/Sigil conversion (${Math.round(mult * 100)}%): ${converted}<br/>Pact bonus: ${pactBonus}<br/>Slay bonus: ${slayBonus}<br/><b>Total: +${total} Embers</b></p></div><div class="modal-box"><h3>BUILD</h3><p>Spirit: ${Object.entries(s.spirits).map(([n, l]) => `${n} Lv.${l}`).join(', ') || 'None'}<br/>Relic: ${s.relics.map(id => this.relicData(id)?.name).join(', ') || 'None'}<br/>Cause: ${cause || 'Escaped'}</p></div></div>`;
    const tips = result === 'mimic' ? 'Mimic Shrine menghukum pemain yang tidak membatalkan interaksi ketika tanda bahaya muncul.' : result === 'death' ? this.deathTip(cause) : result === 'escape' ? 'Kamu memilih mengamankan hasil. Pelajari pola Reaper untuk mencoba Slay pada run berikutnya.' : 'Reaper berhasil dikalahkan. Build dan timing kamu cukup kuat untuk menuntaskan sumpah.';
    this.ui.showModal({
      eyebrow: result === 'death' || result === 'mimic' ? 'RUN ENDED' : 'RUN COMPLETE',
      title: result === 'slay' ? 'THE REAPER IS SILENT' : result === 'escape' ? 'ESCAPED THE ASH' : result === 'mimic' ? 'MIMIC CLAIMED YOU' : 'YOU DIED',
      body: `<p>${result === 'death' ? `Dikalahkan oleh <b>${cause}</b>.` : result === 'mimic' ? 'Kamu memasuki Shrine mimic. AP dan Sigil dikonversi 100%.' : result === 'escape' ? 'Kamu berhasil mencapai portal dan membawa pulang hasil run.' : 'Kamu mengalahkan Reaper dan mematahkan sumpah terakhir.'}</p>${lines}<div class="modal-note">${tips}</div><div class="modal-note">Progres unlock berikutnya: ${this.nextUnlockText()}</div><div class="progress-meter"><i style="width:${this.nextUnlockProgress()}%"></i></div>`,
      actions: [
        { label: 'ONE MORE RUN', primary: true, onClick: () => this.startRun(this.character) },
        { label: 'REPLAY SEED', onClick: () => { this.nextRunSeed = s.runSeed; this.pendingRunPacts = [...s.pacts]; this.startRun(this.character); } },
        { label: 'THE HUB', onClick: () => this.showHub() },
        { label: 'MENU UTAMA', onClick: () => this.showTitle() }
      ],
      closeable: false,
      wide: true
    });
  }

  deathTip(cause) {
    if (String(cause).includes('Bonehound')) return 'Bonehound memberi wind-up ketika menunduk. Dodge saat charge dimulai, bukan setelah menyentuh pemain.';
    if (String(cause).includes('Archer')) return 'Panah tidak membelok. Bergerak menyamping saat Archer membidik atau dekati untuk mengganggu jarak tembak.';
    if (String(cause).includes('Bloat')) return 'Bloat meledak setelah wind-up. Mundur ketika tubuhnya mulai menyala; ledakannya juga dapat melukai musuh.';
    if (String(cause).includes('Reaper')) return 'Countdown Final Bell terlihat. Pilih Escape sebelum hitung mundur habis atau fokuskan damage ke Reaper.';
    return 'Perhatikan telegraph sebelum serangan. Jaga stamina untuk menghindar, dan prioritaskan Archer/Hexcaller ketika mereka memperkuat kerumunan.';
  }

  nextUnlock() { return Object.values(CHARACTERS).filter(c => !this.save.unlocked.includes(c.id)).sort((a, b) => a.unlock - b.unlock)[0] || null; }
  nextUnlockText() { const next = this.nextUnlock(); return next ? `${Math.max(0, next.unlock - this.save.embers)} Embers lagi untuk ${next.id}.` : 'Semua karakter terbuka.'; }
  nextUnlockProgress() {
    const n = this.nextUnlock();
    if (!n) return 100;
    const prev = Math.max(0, ...Object.values(CHARACTERS).filter(c => this.save.unlocked.includes(c.id)).map(c => c.unlock));
    return clamp(((this.save.embers - prev) / Math.max(1, n.unlock - prev)) * 100, 0, 100);
  }

  update(dt) {
    if (this.mode !== 'playing') return;
    this.s.time += dt;
    this.player.curseTimer = Math.max(0, (this.player.curseTimer || 0) - dt);
    this.updateRunEvents(dt);
    this.updatePlayer(dt);
    this.updateSpirits(dt);
    this.spawnDirector(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateInteraction(dt);
    this.updateHUD();
  }

  updateHUD() { if (this.s) this.ui.updateHUD(this); }

  render() {
    const c = this.ctx;
    c.save();
    c.scale(this.dpr, this.dpr);

    let cam = this.s ? this.camera() : { x: 0, y: 0 };
    if (this.save.settings.screenShake && this.shake > 0) {
      c.translate(Math.sin(performance.now() * 0.071) * this.shake, Math.cos(performance.now() * 0.053) * this.shake);
      this.shake = Math.max(0, this.shake - 0.45);
    }

    c.fillStyle = '#090d14';
    c.fillRect(0, 0, this.W, this.H);

    if (!this.s) {
      this.drawTitleBackdrop(c);
      if (this.vignetteCache) c.drawImage(this.vignetteCache, 0, 0);
      c.restore();
      return;
    }

    c.save();
    c.translate(-cam.x, -cam.y);
    this.drawWorld(c, cam);
    c.restore();

    if (this.vignetteCache) c.drawImage(this.vignetteCache, 0, 0);
    this.drawCompassMap(c);

    if (this.mode === 'paused' || this.mode === 'levelup' || this.mode === 'shrine' || this.mode === 'mark') {
      c.fillStyle = 'rgba(5, 7, 11, 0.28)';
      c.fillRect(0, 0, this.W, this.H);
    }
    c.restore();
  }

  drawTitleBackdrop(c) {
    if (this.arenaCache) {
      const ox = (CONFIG.world.width - this.W) * 0.5;
      const oy = (CONFIG.world.height - this.H) * 0.5;
      c.drawImage(this.arenaCache, ox, oy, this.W, this.H, 0, 0, this.W, this.H);
    }
    const t = performance.now() * 0.001;
    for (let i = 0; i < 42; i++) {
      const x = ((i * 173 + t * (10 + (i % 5) * 3)) % this.W);
      const y = this.H - (((i * 97 + t * (18 + (i % 7) * 4)) % this.H));
      c.fillStyle = i % 4 === 0 ? 'rgba(231, 189, 112, 0.35)' : 'rgba(180, 198, 220, 0.16)';
      c.fillRect(x, y, 2.2, 2.2);
    }
    const g = c.createRadialGradient(this.W / 2, this.H / 2, 40, this.W / 2, this.H / 2, 380);
    g.addColorStop(0, 'rgba(155, 72, 66, 0.18)');
    g.addColorStop(1, 'rgba(9, 12, 18, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, this.W, this.H);
  }

  drawWorld(c, cam) {
    const s = this.s, p = this.player;
    const W = CONFIG.world.width, H = CONFIG.world.height;

    if (this.arenaCache) {
      const sx = clamp(cam.x, 0, W - this.W);
      const sy = clamp(cam.y, 0, H - this.H);
      const sw = Math.min(this.W + 80, W - sx);
      const sh = Math.min(this.H + 80, H - sy);
      c.drawImage(this.arenaCache, sx, sy, sw, sh, sx, sy, sw, sh);
    }

    // Boreas frost lane
    if (s.spirits.Boreas) {
      const lv = s.spirits.Boreas;
      const w = lv >= 10 ? 1100 : 48 + (lv - 1) * 36;
      const grad = c.createLinearGradient(p.x - w / 2, 0, p.x + w / 2, 0);
      grad.addColorStop(0, 'rgba(135, 216, 239, 0)');
      grad.addColorStop(0.5, 'rgba(135, 216, 239, 0.14)');
      grad.addColorStop(1, 'rgba(135, 216, 239, 0)');
      c.fillStyle = grad;
      c.fillRect(p.x - w / 2, 0, w, H);
    }

    // Hazard zones
    if (s.zones) {
      for (const z of s.zones) {
        const zg = c.createRadialGradient(z.x, z.y, 6, z.x, z.y, z.r);
        zg.addColorStop(0, 'rgba(218, 92, 106, 0.34)');
        zg.addColorStop(1, 'rgba(162, 79, 90, 0.05)');
        c.fillStyle = zg;
        c.beginPath(); c.arc(z.x, z.y, z.r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(232, 118, 128, 0.72)';
        c.lineWidth = 1.5;
        c.stroke();
      }
    }

    // XP orbs
    for (const orb of s.orbs) {
      c.fillStyle = '#e8c779';
      c.beginPath(); c.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff3c9';
      c.fillRect(orb.x - 1, orb.y - 3.5, 2, 7);
    }

    // Chests
    for (const chest of s.chests) {
      if (chest.opened) continue;
      c.fillStyle = '#6f4c2f'; c.fillRect(chest.x - 9, chest.y - 7, 18, 14);
      c.strokeStyle = '#e7bd70'; c.lineWidth = 1.5; c.strokeRect(chest.x - 9, chest.y - 7, 18, 14);
      c.fillStyle = '#fff0be'; c.fillRect(chest.x - 2, chest.y - 2, 4, 4);
    }

    // Shrines
    for (const sh of s.shrines) {
      c.save();
      c.translate(sh.x, sh.y);
      const pulse = 0.5 + 0.5 * Math.sin(s.time * 3 + sh.glow);
      const aura = c.createRadialGradient(0, 0, 4, 0, 0, 38 + pulse * 8);
      if (sh.fake) {
        aura.addColorStop(0, 'rgba(221, 102, 108, 0.42)');
        aura.addColorStop(1, 'rgba(153, 67, 77, 0)');
      } else {
        aura.addColorStop(0, 'rgba(231, 189, 112, 0.42)');
        aura.addColorStop(1, 'rgba(230, 190, 108, 0)');
      }
      c.fillStyle = aura;
      c.beginPath(); c.arc(0, 0, 38 + pulse * 8, 0, Math.PI * 2); c.fill();
      c.fillStyle = sh.fake ? '#a94f5a' : '#dfbd76';
      c.fillRect(-8, -12, 16, 24);
      c.fillStyle = '#fff0c4';
      c.fillRect(-3, -18, 6, 10);
      c.strokeStyle = sh.fake ? '#e57780' : '#f5d996';
      c.lineWidth = 2;
      c.strokeRect(-10, -14, 20, 28);
      if (sh.fake) { c.fillStyle = '#f6cccc'; c.font = 'bold 10px ui-monospace,monospace'; c.textAlign = 'center'; c.fillText('?', 0, 34); }
      c.restore();
    }

    // Summoning Marks
    for (const mark of s.marks) {
      c.save();
      c.translate(mark.x, mark.y);
      c.rotate(s.time);
      c.strokeStyle = '#c89ee6'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, -14); c.lineTo(13, 0); c.lineTo(0, 14); c.lineTo(-13, 0); c.closePath(); c.stroke();
      c.fillStyle = 'rgba(141, 96, 155, 0.38)'; c.fill();
      c.rotate(-s.time);
      c.fillStyle = '#efe0fa'; c.font = 'bold 9px ui-monospace,monospace'; c.textAlign = 'center'; c.fillText('M', 0, 3);
      c.restore();
    }

    // Portal
    if (s.portal?.active) {
      c.save();
      c.translate(s.portal.x, s.portal.y);
      c.strokeStyle = '#92e3e1'; c.lineWidth = 4;
      c.beginPath(); c.ellipse(0, 0, 22, 36, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = 'rgba(101, 174, 176, 0.32)'; c.beginPath(); c.ellipse(0, 0, 17, 30, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }

    // Gaia orbiting stones
    if (s.spirits.Gaia) {
      const lv = s.spirits.Gaia;
      const count = 2 + (lv >= 4 ? 1 : 0) + (lv >= 7 ? 1 : 0) + (lv >= 10 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const a = p.gaiaAngle + (i * Math.PI * 2) / count;
        const gx = p.x + Math.cos(a) * 54, gy = p.y + Math.sin(a) * 54;
        c.save(); c.translate(gx, gy); c.rotate(a);
        c.fillStyle = '#9fb991';
        c.beginPath(); c.moveTo(-7, -5); c.lineTo(3, -8); c.lineTo(9, 2); c.lineTo(1, 8); c.lineTo(-8, 4); c.closePath(); c.fill();
        c.strokeStyle = '#dce8cc'; c.stroke();
        c.restore();
      }
    }

    // Enemies
    for (const e of s.enemies) this.drawEnemy(c, e);

    // Projectiles with trails
    c.lineCap = 'round';
    for (const b of s.playerShots) {
      c.strokeStyle = b.color;
      c.globalAlpha = 0.45;
      c.lineWidth = Math.max(1.5, b.r * 0.9);
      c.beginPath(); c.moveTo(b.px ?? b.x, b.py ?? b.y); c.lineTo(b.x, b.y); c.stroke();
      c.globalAlpha = 1;
      c.fillStyle = b.color;
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.fill();
    }
    for (const b of s.enemyShots) {
      c.strokeStyle = 'rgba(235, 130, 128, 0.55)';
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(b.px ?? b.x, b.py ?? b.y); c.lineTo(b.x, b.y); c.stroke();
      c.fillStyle = b.color;
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#f8dfbe'; c.lineWidth = 1; c.stroke();
    }

    // Particles
    for (const a of s.particles) {
      c.globalAlpha = clamp(a.life / (a.max || 0.55), 0, 1);
      c.fillStyle = a.color;
      c.fillRect(a.x, a.y, a.size, a.size);
    }
    c.globalAlpha = 1;

    // Floating combat text
    for (const t of s.texts) {
      c.globalAlpha = clamp(t.life / t.max, 0, 1);
      c.fillStyle = '#090c12';
      c.font = 'bold 12px ui-monospace,monospace';
      c.textAlign = 'center';
      c.fillText(t.text, t.x + 1, t.y + 1);
      c.fillStyle = t.color;
      c.fillText(t.text, t.x, t.y);
    }
    c.globalAlpha = 1;

    this.drawPlayer(c, p);

    // Interaction indicator
    const target = this.currentInteraction();
    if (target) {
      c.strokeStyle = 'rgba(234, 203, 139, 0.72)';
      c.setLineDash([4, 4]);
      c.beginPath(); c.arc(target.x, target.y, 31, 0, Math.PI * 2); c.stroke();
      c.setLineDash([]);
    }
    if (this.eHeld && target && target.kind === 'shrine') {
      c.strokeStyle = target.fake ? '#e66c79' : '#e7c47a';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(target.x, target.y, 36, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, this.interactionProgress / 1.5));
      c.stroke();
    }
  }

  drawEnemy(c, e) {
    c.save();
    c.translate(e.x, e.y);
    const pulse = 1 + 0.04 * Math.sin(this.s.time * 8 + e.x);
    if (e.mode === 'windup') {
      const tg = c.createRadialGradient(0, 0, e.r * 0.4, 0, 0, e.r + 16);
      tg.addColorStop(0, 'rgba(231, 108, 112, 0.05)');
      tg.addColorStop(1, 'rgba(231, 108, 112, 0.34)');
      c.fillStyle = tg;
      c.beginPath(); c.arc(0, 0, e.r + 16, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ff7b7f'; c.lineWidth = e.boss ? 4 : 2; c.setLineDash([4, 4]);
      c.beginPath(); c.arc(0, 0, e.r + 11, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    }
    if (e.type === 'wraith' && e.phase === 1) c.globalAlpha = 0.32;
    if (e.blind > 0) c.globalAlpha *= 0.6;

    c.fillStyle = 'rgba(0, 0, 0, 0.46)';
    c.beginPath(); c.ellipse(0, e.r * 0.65, e.r * 1.1, e.r * 0.48, 0, 0, Math.PI * 2); c.fill();

    const bodyColor = e.hitFlash > 0 ? '#fff5e0' : e.frozen > 0 ? '#8fe1ef' : e.color;
    c.fillStyle = bodyColor;

    if (e.type === 'archer') {
      c.beginPath(); c.moveTo(0, -e.r); c.lineTo(e.r * 0.8, 0); c.lineTo(0, e.r); c.lineTo(-e.r * 0.8, 0); c.closePath(); c.fill();
      c.strokeStyle = '#4c3830'; c.stroke();
    } else if (e.type === 'shield') {
      c.beginPath(); c.roundRect(-e.r, -e.r, e.r * 2, e.r * 2, 4); c.fill();
      c.fillStyle = '#c9d0d6'; c.fillRect(-e.r * 0.45, -e.r * 0.75, e.r * 0.9, e.r * 1.5);
    } else if (e.type === 'hound') {
      c.beginPath(); c.moveTo(-e.r, -e.r * 0.65); c.lineTo(e.r * 0.8, -e.r); c.lineTo(e.r * 1.25, 0); c.lineTo(e.r * 0.7, e.r * 0.7); c.lineTo(-e.r, e.r * 0.7); c.closePath(); c.fill();
    } else if (e.type === 'hexcaller') {
      c.beginPath(); c.moveTo(0, -e.r * 1.2); c.lineTo(e.r, 0); c.lineTo(0, e.r * 1.2); c.lineTo(-e.r, 0); c.closePath(); c.fill();
      c.strokeStyle = '#a4c99c'; c.beginPath(); c.arc(0, 0, e.r + 5, 0, Math.PI * 2); c.stroke();
    } else if (e.type === 'bloat') {
      c.beginPath(); c.arc(0, 0, e.r * pulse, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#daaaa0'; c.stroke();
    } else if (e.boss) {
      c.beginPath(); c.moveTo(0, -e.r * 1.25); c.lineTo(e.r * 0.85, -e.r * 0.55); c.lineTo(e.r * 1.15, e.r * 0.45); c.lineTo(0, e.r * 1.1); c.lineTo(-e.r * 1.15, e.r * 0.45); c.lineTo(-e.r * 0.85, -e.r * 0.55); c.closePath(); c.fill();
      c.strokeStyle = e.type === 'reaper' ? '#f4f0e5' : '#e8c2b2'; c.lineWidth = 3; c.stroke();
    } else if (e.type === 'brute') {
      c.fillRect(-e.r, -e.r, e.r * 2, e.r * 2);
      c.strokeStyle = '#e4b9a2'; c.lineWidth = 2; c.strokeRect(-e.r, -e.r, e.r * 2, e.r * 2);
    } else {
      c.beginPath(); c.arc(0, 0, e.r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#453037'; c.lineWidth = 2; c.stroke();
    }

    if (e.bleed > 0) { c.fillStyle = '#ed5d68'; c.beginPath(); c.arc(0, -e.r - 6, 3, 0, Math.PI * 2); c.fill(); }
    if (e.burn > 0) { c.fillStyle = '#ffb45e'; c.fillRect(-2, -e.r - 11, 4, 6); }
    if (e.frozen > 0) { c.strokeStyle = '#99e9ff'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, e.r + 3, 0, Math.PI * 2); c.stroke(); }
    if (e.rank > 1 && !e.boss) {
      c.fillStyle = e.rank === 3 ? '#f0b1b1' : '#e9c887';
      c.font = 'bold 8px ui-monospace,monospace';
      c.textAlign = 'center';
      c.fillText(e.rank === 3 ? 'ELITE' : 'VETERAN', 0, -e.r - 13);
    }
    c.restore();

    if (e.boss) {
      const width = e.type === 'reaper' ? 92 : 76;
      c.fillStyle = '#421f29'; c.fillRect(e.x - width / 2, e.y - e.r - 14, width, 5);
      c.fillStyle = '#dc7278'; c.fillRect(e.x - width / 2, e.y - e.r - 14, width * Math.max(0, e.hp / e.maxHp), 5);
      c.fillStyle = '#f2d9ca'; c.font = '10px ui-monospace,monospace'; c.textAlign = 'center'; c.fillText(e.name, e.x, e.y - e.r - 20);
    }
  }

  drawPlayer(c, p) {
    c.save();
    c.translate(p.x, p.y);
    if (p.invuln > 0 && p.dodgeTime > 0) {
      c.globalAlpha = 0.42;
      c.fillStyle = '#a5e2f1';
      c.beginPath(); c.arc(-p.dodgeVX * 0.025, -p.dodgeVY * 0.025, p.r + 2, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 1;
    }
    const aura = c.createRadialGradient(0, 0, 2, 0, 0, 30);
    aura.addColorStop(0, 'rgba(231, 189, 112, 0.24)');
    aura.addColorStop(1, 'rgba(231, 189, 112, 0)');
    c.fillStyle = aura;
    c.beginPath(); c.arc(0, 0, 30, 0, Math.PI * 2); c.fill();

    c.fillStyle = 'rgba(0, 0, 0, 0.52)';
    c.beginPath(); c.ellipse(0, 9, 14, 6, 0, 0, Math.PI * 2); c.fill();

    const color = CHARACTERS[this.character]?.color || '#dfc8a2';
    c.fillStyle = color;
    c.beginPath(); c.moveTo(0, -p.r - 4); c.lineTo(p.r * 0.85, -p.r * 0.35); c.lineTo(p.r * 0.72, p.r * 0.9); c.lineTo(-p.r * 0.72, p.r * 0.9); c.lineTo(-p.r * 0.85, -p.r * 0.35); c.closePath(); c.fill();
    c.strokeStyle = '#53453d'; c.lineWidth = 2; c.stroke();

    c.fillStyle = '#201b1d'; c.beginPath(); c.arc(0, -3, 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f2e2c8'; c.fillRect(-3, -5, 6, 2);

    c.save();
    c.rotate(Math.atan2(p.aimY, p.aimX));
    c.fillStyle = '#7e7262'; c.fillRect(4, -3, 13, 6);
    c.fillStyle = '#e7bd70'; c.fillRect(13, -2, 5, 4);
    c.restore();

    if (p.invuln > 0) { c.strokeStyle = 'rgba(139, 216, 240, 0.72)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, p.r + 8, 0, Math.PI * 2); c.stroke(); }
    if (p.smokeTimer > 0) { c.strokeStyle = 'rgba(172, 181, 192, 0.6)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 38, 0, Math.PI * 2); c.stroke(); }
    c.restore();
  }

  drawCompassMap(c) {
    if (!this.s) return;
    const m = { x: this.W - 118, y: this.H - 94, w: 102, h: 76 };
    c.fillStyle = 'rgba(7, 11, 16, 0.82)';
    c.fillRect(m.x, m.y, m.w, m.h);
    c.strokeStyle = 'rgba(231, 189, 112, 0.45)';
    c.strokeRect(m.x, m.y, m.w, m.h);
    const sx = m.w / CONFIG.world.width, sy = m.h / CONFIG.world.height;
    const p = this.player;
    c.fillStyle = '#f0d28d'; c.beginPath(); c.arc(m.x + p.x * sx, m.y + p.y * sy, 3, 0, Math.PI * 2); c.fill();
    for (const sh of this.s.shrines) { if (sh.fake) continue; c.fillStyle = '#e6c47a'; c.fillRect(m.x + sh.x * sx - 2, m.y + sh.y * sy - 2, 4, 4); }
    for (const mark of this.s.marks) { c.fillStyle = '#bc91d7'; c.fillRect(m.x + mark.x * sx - 2, m.y + mark.y * sy - 2, 4, 4); }
    if (this.s.boss) { c.fillStyle = '#e77a81'; c.beginPath(); c.arc(m.x + this.s.boss.x * sx, m.y + this.s.boss.y * sy, 3.5, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#9aa8b8'; c.font = 'bold 7px ui-monospace,monospace'; c.textAlign = 'left'; c.fillText('ASHEN REACH', m.x + 5, m.y + 10);
  }

  loop(now) {
    const elapsed = Math.min(CONFIG.performance.maxFrameDelta, (now - this.last) / 1000 || 0);
    this.last = now;
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - elapsed);
    } else if (this.mode === 'playing') {
      this.acc += elapsed * this.speed;
      let steps = 0;
      while (this.acc >= CONFIG.performance.fixedStep && steps++ < 32 && this.mode === 'playing') {
        this.update(CONFIG.performance.fixedStep);
        this.acc -= CONFIG.performance.fixedStep;
      }
      if (steps >= 32) this.acc = 0;
    }
    this.render();
    requestAnimationFrame(this.loop);
  }
}
