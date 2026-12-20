export class UI {
  constructor(game) {
    this.game = game;
    this.$ = id => document.getElementById(id);
    this.root = this.$('modalRoot');
    this.body = this.$('modalBody');
    this.footer = this.$('modalFooter');
    this.callbacks = [];
    this.toastTimer = null;
    this.bindBase();
  }

  bindBase() {
    this.$('modalClose').addEventListener('click', () => this.game?.onModalClose?.());
    this.root.addEventListener('click', e => {
      if (e.target.classList.contains('modal-backdrop')) this.game?.onModalClose?.();
    });
    this.footer.addEventListener('click', e => {
      const b = e.target.closest('[data-footer]');
      if (!b) return;
      const fn = this.callbacks[Number(b.dataset.footer)];
      if (fn) fn();
    });
    this.body.addEventListener('click', e => {
      const b = e.target.closest('[data-choice]');
      if (!b) return;
      const fn = this.callbacks[Number(b.dataset.choice)];
      if (fn) fn();
    });
  }

  showModal({ eyebrow = 'ASHEN OATH', title, body = '', actions = [], closeable = true, wide = false }) {
    this.$('modalEyebrow').textContent = eyebrow;
    this.$('modalTitle').textContent = title;
    this.body.innerHTML = body;
    this.footer.innerHTML = '';
    this.callbacks = [];
    actions.forEach((a, i) => {
      this.callbacks.push(a.onClick || (() => {}));
      const b = document.createElement('button');
      b.className = a.primary ? 'btn-primary' : a.danger ? 'btn-danger' : 'btn-secondary';
      b.textContent = a.label;
      b.dataset.footer = String(i);
      if (a.disabled) b.disabled = true;
      this.footer.appendChild(b);
    });
    const close = this.$('modalClose');
    close.classList.toggle('hidden', !closeable);
    this.root.classList.remove('hidden');
    this.root.querySelector('.modal-shell').style.width = wide ? 'min(920px,100%)' : '';
  }

  showCards({ eyebrow = 'LEVEL UP', title, subtitle = '', cards = [], footerActions = [] }) {
    const html = `${subtitle ? `<p>${subtitle}</p>` : ''}<div class="choice-grid">${cards.map((c, i) => `<button class="choice-card" data-choice="${i}"><span class="choice-tag">${c.tag || c.rarity || 'UPGRADE'}</span><strong>${c.name}</strong><small>${c.description}</small><span class="choice-foot">${c.foot || 'PILIH'}</span></button>`).join('')}</div>`;
    this.callbacks = cards.map(c => c.onChoose);
    this.$('modalEyebrow').textContent = eyebrow;
    this.$('modalTitle').textContent = title;
    this.body.innerHTML = html;
    this.footer.innerHTML = '';
    footerActions.forEach(a => {
      const b = document.createElement('button');
      b.className = a.primary ? 'btn-primary' : 'btn-secondary';
      b.textContent = a.label;
      b.disabled = !!a.disabled;
      b.addEventListener('click', a.onClick);
      this.footer.appendChild(b);
    });
    this.$('modalClose').classList.add('hidden');
    this.root.classList.remove('hidden');
  }

  hideModal() {
    this.root.classList.add('hidden');
    this.callbacks = [];
  }

  toast(message, kind = 'normal') {
    const el = this.$('toast');
    el.textContent = message;
    el.classList.remove('hidden');
    el.dataset.kind = kind;
    el.style.borderColor = kind === 'danger' ? '#c25d67' : kind === 'success' ? '#63a476' : '#b89452';
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  hudVisible(on) {
    this.$('hud').classList.toggle('hidden', !on);
  }

  updateHUD(g) {
    const p = g.player;
    if (!p) return;
    const pct = (a, b) => `${Math.max(0, Math.min(100, (a / Math.max(1, b)) * 100))}%`;
    this.$('hudCharacter').textContent = g.character.toUpperCase();
    this.$('hudLevel').textContent = g.level;

    const kits = {
      Duelist: [
        ['Dodge / Riposte', 'Hindari serangan. Perfect Dodge memicu counter bila punya Riposte.'],
        ['Dash Strike', 'Dash menembus musuh, memberi bleed. CD 6 detik.'],
        ['Quickdraw', 'Enam tembakan cepat ke target prioritas. CD 10 detik.'],
        ['Smoke Bomb', 'Terbuka level 5. Blind dan slow musuh sekitar.'],
        ['Dead Man’s Hand', 'Terbuka level 10. Eksekusi musuh biasa yang terluka.']
      ],
      Warden: [
        ['Dodge / Guard', 'Dodge dengan stamina; Warden menerima damage lebih rendah.'],
        ['Bastion Charge', 'Charge pendek dan memberi guard setelahnya.'],
        ['Aegis Pulse', 'Menambah shield dan mendorong musuh sekitar.'],
        ['Iron Quake', 'Terbuka level 5. Menghentikan dan memperlambat kerumunan.'],
        ['Last Stand', 'Terbuka level 10. Pulihkan HP dan perkuat pertahanan sementara.']
      ],
      Hexer: [
        ['Dodge / Curse', 'Dodge; musuh yang terkena curse menerima damage tambahan.'],
        ['Umbral Step', 'Dash meninggalkan curse pada musuh yang dilalui.'],
        ['Soul Lance', 'Tiga proyektil kutukan ke target terdekat.'],
        ['Grave Hex', 'Terbuka level 5. Kutuk dan perlambat musuh sekitar.'],
        ['Soul Harvest', 'Terbuka level 10. Hantam musuh yang sudah ditandai.']
      ],
      Tinkerer: [
        ['Dodge / Device', 'Dodge; turret menjadi sumber tekanan jarak jauh.'],
        ['Clockwork Turret', 'Deploy turret otomatis selama 9 detik.'],
        ['Scrap Bomb', 'Ledakan area pada musuh terdekat.'],
        ['Repair Drone', 'Terbuka level 5. Pulihkan HP dan shield.'],
        ['Overclock', 'Terbuka level 10. Turret lebih kuat dan bertahan lebih lama.']
      ]
    };

    const kit = kits[g.character] || kits.Duelist;
    const panelTitle = document.querySelector('#sidebar .side-panel .panel-title');
    if (panelTitle) panelTitle.textContent = `${g.character.toUpperCase()} COMBAT KIT`;

    document.querySelectorAll('#sidebar .kit-row').forEach((row, i) => {
      const b = row.querySelector('b');
      const small = row.querySelector('small');
      const kbd = row.querySelector('kbd');
      const bindings = {
        0: g.controls.dodge,
        1: g.controls.skill1,
        2: g.controls.skill2,
        3: g.controls.skill3,
        4: g.controls.skill4
      };
      if (kbd) kbd.textContent = String(bindings[i] || kbd.textContent).toUpperCase();
      if (kit[i]) {
        b.textContent = kit[i][0];
        small.textContent = kit[i][1];
      }
    });

    const cc = document.querySelector('.controls-copy');
    if (cc) {
      cc.innerHTML = `<b>${g.controls.up.toUpperCase()}${g.controls.left.toUpperCase()}${g.controls.down.toUpperCase()}${g.controls.right.toUpperCase()}</b> Gerak · <b>${g.controls.dodge.toUpperCase()}</b> Dodge · <b>${g.controls.interact.toUpperCase()}</b> Interaksi · <b>${g.controls.skill1}-${g.controls.skill4}</b> Skill · <b>${g.controls.pause.toUpperCase()}</b> Jeda`;
    }

    this.$('hudHp').textContent = `${Math.ceil(p.hp)} / ${Math.ceil(p.maxHp)}`;
    this.$('hpFill').style.width = pct(p.hp, p.maxHp);
    this.$('hudStamina').textContent = `${Math.floor(p.stamina)} / ${Math.floor(p.maxStamina)}`;
    this.$('staminaFill').style.width = pct(p.stamina, p.maxStamina);
    this.$('hudXp').textContent = `${Math.floor(g.xp)} / ${g.xpNeed}`;
    this.$('xpFill').style.width = pct(g.xp, g.xpNeed);

    const stage = Math.min(6, Math.floor(g.time / 300) + 1);
    const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'][stage - 1];
    this.$('hudStage').textContent = `STAGE ${roman} · RANK ${g.rank}`;
    this.$('hudKills').textContent = `${g.kills} KILLS`;
    this.$('hudSpiritCount').textContent = `${Object.keys(g.spirits).length}/3`;
    this.$('hudRelicCount').textContent = `${g.relics.length}/3`;
    this.$('hudAp').textContent = String(g.ap);
    this.$('hudClock').textContent = g.formatTime(g.time);
    this.$('hudObjective').textContent = g.reaper ? `FINAL BELL · ${Math.ceil(g.reaperRemaining() || 0)}s` : 'FOLLOW THE ASHEN OATH';

    const target = g.nearestObjective();
    this.$('compassText').textContent = target ? target.label : 'Menunggu shrine';
    this.$('compassArrow').textContent = target ? g.compassGlyph(target.x, target.y) : '◇';

    const b = g.boss;
    this.$('bossHud').classList.toggle('hidden', !b || b.dead);
    if (b && !b.dead) {
      this.$('bossName').textContent = b.name;
      this.$('bossPhase').textContent = `PHASE ${b.phase + 1}${b.affixes?.length ? ' · ' + b.affixes.join(' + ') : ''}`;
      this.$('bossFill').style.width = `${Math.max(0, (b.hp / b.maxHp) * 100)}%`;
    }

    const near = g.currentInteraction();
    this.$('interactionHint').classList.toggle('hidden', !near);
    if (near) {
      const progress = g.interactionProgress / 1.5;
      this.$('interactionHint').textContent = `${near.kind === 'shrine' ? 'TAHAN E' : 'TEKAN E'} · ${near.kind === 'shrine' ? Math.round(progress * 100) + '%' : 'INTERAKSI'}`;
    }

    this.$('sideSpirits').innerHTML = Object.entries(g.spirits).length
      ? Object.entries(g.spirits).map(([n, l]) => `<div class="build-item"><span>${n}${l >= 10 ? ' · EVOLVED' : ''}</span><b>LV ${l}/10</b></div>`).join('')
      : '<div class="list-empty">Belum ada Spirit</div>';
    this.$('sideRelics').innerHTML = g.relics.length
      ? g.relics.map(id => {
          const r = g.relicData(id);
          return `<div class="build-item"><span>${r?.name || id}</span><b>${r?.rarity || '—'}</b></div>`;
        }).join('')
      : '<div class="list-empty">Belum ada Relic</div>';

    this.$('sideDamage').textContent = Math.floor(g.damageDealt).toLocaleString('id-ID');
    this.$('sideTaken').textContent = Math.floor(g.damageTaken).toLocaleString('id-ID');
    this.$('sidePerfect').textContent = String(g.perfectDodges);
    this.$('sideBosses').textContent = String(g.bossesDefeated);

    this.$('dodgeState').textContent = p.dodgeCd > 0 ? `${p.dodgeCd.toFixed(1)}s` : p.stamina < g.dodgeCost() ? 'LOW STA' : 'READY';
    this.$('skill1Cd').textContent = p.skillCd[1] > 0 ? `${p.skillCd[1].toFixed(1)}s` : 'READY';
    this.$('skill2Cd').textContent = p.skillCd[2] > 0 ? `${p.skillCd[2].toFixed(1)}s` : 'READY';
    this.$('skill3Cd').textContent = g.level < 5 ? 'LV 5' : p.skillCd[3] > 0 ? `${p.skillCd[3].toFixed(1)}s` : 'READY';
    this.$('skill4Cd').textContent = g.level < 10 ? 'LV 10' : p.skillCd[4] > 0 ? `${p.skillCd[4].toFixed(1)}s` : 'READY';
    this.$('runLog').innerHTML = g.log.slice(-6).reverse().map(x => `<div>› ${x}</div>`).join('') || 'Belum ada aktivitas.';
  }
}
