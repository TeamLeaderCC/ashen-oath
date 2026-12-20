export const CONFIG = {
  version: '0.4.0',
  canvas: { width: 960, height: 600 },
  world: { width: 2200, height: 1600, margin: 60 },
  run: {
    duration: 1800,
    stageSeconds: 300,
    shrineMin: 150,
    shrineMax: 255,
    shrineLife: 60,
    shrineHold: 1.5,
    bossTimes: [300, 600, 900, 1200, 1500],
    mimicUnlock: 600,
    reaperPortalDelay: 60,
    reaperKillDelay: 150
  },
  performance: {
    maxEnemies: 150,
    maxProjectiles: 320,
    maxParticles: 700,
    fixedStep: 1 / 60,
    maxFrameDelta: 0.1
  },
  economy: {
    normalDeath: 0.5,
    mimicDeath: 1,
    victory: 1.5,
    embersPerMinute: 1,
    freeMarkChance: 0.15,
    markPityDeals: 2
  },
  combat: {
    bleedDamage: 3,
    bleedInterval: 0.65,
    bleedDuration: 4,
    bleedMaxStacks: 3,
    burnDamage: 8,
    burnInterval: 0.5,
    burnDuration: 3,
    perfectDodgeWindow: 0.22,
    dodgeDuration: 0.34,
    dodgeIFrames: 0.29
  }
};

export const CHARACTERS = {
  Duelist: {
    id: 'Duelist',
    title: 'The Last Gambler',
    unlock: 0,
    hp: 80,
    stamina: 120,
    speed: 205,
    damage: 10,
    attackRate: 0.46,
    color: '#dfc8a2',
    passive: 'Riposte',
    description: 'Lincah, rapuh, revolver dan dagger. Perfect dodge menjadi serangan balasan.'
  },
  Warden: {
    id: 'Warden',
    title: 'The Ashen Wall',
    unlock: 180,
    hp: 125,
    stamina: 105,
    speed: 172,
    damage: 13,
    attackRate: 0.72,
    color: '#9baeb2',
    passive: 'Bulwark',
    description: 'Lebih tahan lama. Mengurangi damage masuk dan memperkuat knockback.'
  },
  Hexer: {
    id: 'Hexer',
    title: 'The Oathbreaker',
    unlock: 220,
    hp: 88,
    stamina: 112,
    speed: 190,
    damage: 9,
    attackRate: 0.62,
    color: '#b79ad5',
    passive: 'Malison',
    description: 'Serangan kutukan lebih mudah menerapkan status dan meningkatkan damage status.'
  },
  Tinkerer: {
    id: 'Tinkerer',
    title: 'The Brass Saint',
    unlock: 200,
    hp: 98,
    stamina: 105,
    speed: 184,
    damage: 8,
    attackRate: 0.52,
    color: '#c4a36e',
    passive: 'Overclock',
    description: 'Projectile lebih cepat dan memperoleh turret singkat dari skill pertama.'
  }
};

export const ENEMIES = {
  thrall: { name: 'Thrall', hp: 24, damage: 7, speed: 68, xp: 4, r: 11, color: '#9b7774', behavior: 'melee', windup: 0.44, recovery: 0.62, range: 38, resistance: { fire: 1, ice: 1, bleed: 1 } },
  hound: { name: 'Bonehound', hp: 20, damage: 11, speed: 110, xp: 6, r: 10, color: '#c4b5a0', behavior: 'charge', windup: 0.42, recovery: 0.82, range: 165, resistance: { fire: 1, ice: 0.8, bleed: 1 } },
  archer: { name: 'Archer Husk', hp: 28, damage: 9, speed: 45, xp: 7, r: 10, color: '#b08b69', behavior: 'ranged', windup: 0.68, recovery: 1.25, range: 340, resistance: { fire: 1, ice: 1, bleed: 1 } },
  shield: { name: 'Shieldbearer', hp: 72, damage: 13, speed: 43, xp: 12, r: 14, color: '#858f99', behavior: 'shield', windup: 0.62, recovery: 0.9, range: 42, resistance: { fire: 0.8, ice: 1, bleed: 0.7 } },
  hexcaller: { name: 'Hexcaller', hp: 38, damage: 0, speed: 48, xp: 13, r: 11, color: '#7a9b80', behavior: 'support', windup: 0.7, recovery: 2.4, range: 180, resistance: { fire: 1, ice: 1, bleed: 1 } },
  bloat: { name: 'Bloat', hp: 42, damage: 25, speed: 54, xp: 10, r: 13, color: '#a77f73', behavior: 'explode', windup: 0.9, recovery: 1, range: 48, resistance: { fire: 1.25, ice: 1, bleed: 1 } },
  wraith: { name: 'Ashwraith', hp: 48, damage: 15, speed: 86, xp: 15, r: 12, color: '#9f8eb8', behavior: 'phase', windup: 0.5, recovery: 0.8, range: 48, resistance: { fire: 0.8, ice: 1.2, bleed: 0.6 } },
  brute: { name: 'Gravebrute', hp: 245, damage: 30, speed: 39, xp: 58, r: 19, color: '#a66d66', behavior: 'slam', windup: 1.0, recovery: 1.1, range: 110, resistance: { fire: 1, ice: 0.8, bleed: 0.8 } }
};

export const BOSSES = {
  gravewarden: { name: 'Gravewarden', hp: 980, damage: 23, speed: 48, r: 27, color: '#ae7672', xp: 170, behavior: 'gravewarden', phases: ['Cleave', 'Earthshatter', 'Summon'], affixes: ['Swift', 'Cursed', 'Armored', 'Bloodbound'] },
  matriarch: { name: 'Bone Matriarch', hp: 1450, damage: 27, speed: 42, r: 31, color: '#c1a7a0', xp: 250, behavior: 'matriarch', phases: ['Bone Volley', 'Grave Zone', 'Brood'], affixes: ['Swift', 'Cursed', 'Armored', 'Bloodbound'] },
  reaper: { name: 'The Reaper', hp: 5200, damage: 48, speed: 57, r: 39, color: '#d2d0c7', xp: 0, behavior: 'reaper', phases: ['Harvest', 'Black Tide', 'Final Bell'], affixes: ['Swift', 'Cursed'] }
};

export const SPIRITS = {
  Ifrit: { color: '#f0844d', role: 'Area damage', description: 'Fan api ke kerumunan terdekat dan membakar musuh.', max: 10 },
  Boreas: { color: '#87d8ef', role: 'Control', description: 'Lajur es mengikuti sumbu X pemain; slow dan menumpuk Frost.', max: 10 },
  Raijin: { color: '#f1db79', role: 'Burst', description: 'Petir acak yang melompat ke musuh lain.', max: 10 },
  Gaia: { color: '#9fc18d', role: 'Defense', description: 'Batu orbit mendorong musuh dan memblokir projectile.', max: 10 }
};

export const RELICS = [
  { id: 'riposte', name: 'Riposte', rarity: 'Epic', character: 'Duelist', description: 'Perfect dodge membalas penyerang, memberi bleed, memulihkan stamina, dan mengurangi cooldown Dash.', effect: 'riposte' },
  { id: 'emberglass', name: 'Emberglass Lens', rarity: 'Rare', description: 'Burn damage +25%; Ifrit cooldown -10%.', effect: 'fire' },
  { id: 'frostbite', name: 'Frostbite Reliquary', rarity: 'Rare', description: 'Freeze membutuhkan satu Frost Stack lebih sedikit.', effect: 'ice' },
  { id: 'stormcoil', name: 'Stormcoil', rarity: 'Rare', description: 'Petir melompat satu target tambahan.', effect: 'lightning' },
  { id: 'gaiaheart', name: 'Heart of Gaia', rarity: 'Rare', description: 'HP maksimum +8; damage projectile -14% ketika Gaia aktif.', effect: 'earth' },
  { id: 'bloodvial', name: 'Saint’s Blood Vial', rarity: 'Common', description: 'Membunuh musuh memulihkan sedikit HP.', effect: 'heal' },
  { id: 'ashencompass', name: 'Ashen Compass', rarity: 'Common', description: 'Shrine bertahan 15 detik lebih lama.', effect: 'shrine' },
  { id: 'duelistcoin', name: 'Two-Faced Coin', rarity: 'Epic', description: 'Damage meningkat saat HP di bawah 40%.', effect: 'desperation' },
  { id: 'ironvow', name: 'Iron Vow', rarity: 'Common', description: 'Damage masuk -8%, kecepatan -3%.', effect: 'guard' },
  { id: 'huntersmark', name: 'Hunter’s Mark', rarity: 'Rare', description: 'Target dengan HP tinggi menerima damage ekstra.', effect: 'hunter' }
];

export const STAT_CARDS = [
  { id: 'vitality', name: 'Vitality', rarity: 'Common', description: 'HP maksimum +12 dan pulihkan 12 HP.', apply: p => { p.maxHp += 12; p.hp = Math.min(p.maxHp, p.hp + 12); } },
  { id: 'arsenal', name: 'Arsenal', rarity: 'Common', description: 'Damage dasar +10%.', apply: p => { p.damage *= 1.10; } },
  { id: 'quickhands', name: 'Quick Hands', rarity: 'Common', description: 'Kecepatan serangan +8%.', apply: p => { p.attackRate = Math.max(0.18, p.attackRate * 0.92); } },
  { id: 'stamina', name: 'Deep Lungs', rarity: 'Common', description: 'Stamina maksimum +15 dan regenerasi +1/detik.', apply: p => { p.maxStamina += 15; p.stamina = Math.min(p.maxStamina, p.stamina + 15); p.staRegen += 1; } },
  { id: 'agility', name: 'Ashen Step', rarity: 'Rare', description: 'Kecepatan gerak +6%.', apply: p => { p.speed *= 1.06; } },
  { id: 'precision', name: 'Deadeye', rarity: 'Rare', description: 'Peluang critical +5%.', apply: p => { p.crit += 0.05; } },
  { id: 'focus', name: 'Focused Mind', rarity: 'Rare', description: 'Satu reroll kartu tambahan untuk run ini.', apply: p => { p.rerolls += 1; } }
];

export const DEMON_PRICES = [
  { id: 'blood', name: 'Blood Price', description: 'Max HP −30% sampai shrine berikutnya.', apply: g => { const p = g.player; const lost = Math.min(Math.max(0, p.maxHp - 35), p.maxHp * 0.3); p.curseHpPenalty = (p.curseHpPenalty || 0) + lost; p.maxHp = Math.max(35, p.maxHp - lost); p.hp = Math.min(p.hp, p.maxHp); } },
  { id: 'fatigue', name: 'Fatigue', description: 'Biaya stamina dodge +50% sampai shrine berikutnya.', apply: g => { g.curses.fatigue = true; } },
  { id: 'hunted', name: 'Hunted', description: 'Elite Rank 3 memburumu selama 60 detik.', apply: g => { g.spawnEnemy('brute', true, true); } },
  { id: 'tithe', name: 'Tithe', description: 'Kehilangan 3 AP atau 20% XP level ini.', apply: g => { if (g.ap >= 3) g.ap -= 3; else g.xp *= 0.8; } },
  { id: 'silence', name: 'Silence', description: 'Satu skill aktif acak terkunci sampai shrine berikutnya.', apply: g => { const s = [1, 2, 3, 4].filter(n => n === 1 || n === 2 || (n === 3 && g.level >= 5) || (n === 4 && g.level >= 10)); if (s.length) g.curses.silenced = s[Math.floor(g.random() * s.length)]; } }
];

export const PACT_DEFINITIONS = [
  { id: 'blood-tide', name: 'Blood Tide', price: 'Musuh memberikan +20% damage.', reward: '+22% Embers run' },
  { id: 'swift-hunt', name: 'Swift Hunt', price: 'Musuh bergerak +15% lebih cepat.', reward: '+18% Embers run' },
  { id: 'endless-hunt', name: 'Endless Hunt', price: 'Spawn musuh +18% lebih cepat.', reward: '+20% Embers run' },
  { id: 'hollow-breath', name: 'Hollow Breath', price: 'Cooldown skill aktif +20%.', reward: '+18% Embers run' },
  { id: 'no-respite', name: 'No Respite', price: 'Relic Blood Vial tidak menyembuhkan.', reward: '+15% Embers run' }
];

export const XP_TO_NEXT = level => 100 + 25 * (level - 1) + 25 * Math.floor((level + 1) / 5);
export const conversion = (ap, sigil, multiplier) => Math.floor((ap + sigil) * multiplier);

export const SIGIL_NODES = {
  Duelist: [
    { id: 'bloodcraft', name: 'Bloodcraft', cost: 2, description: 'Damage Bleed +25%.', effect: 'bleed' },
    { id: 'quickstep', name: 'Quickstep', cost: 2, description: 'Biaya dodge -15% dan stamina maksimum +10.', effect: 'step' }
  ],
  Warden: [
    { id: 'bulwark', name: 'Bulwark', cost: 2, description: 'Damage masuk -10% tambahan.', effect: 'guard' },
    { id: 'ironmarch', name: 'Iron March', cost: 2, description: 'HP maksimum +15 dan serangan jarak dekat +8%.', effect: 'iron' }
  ],
  Hexer: [
    { id: 'cursecraft', name: 'Cursecraft', cost: 2, description: 'Damage kutukan +20%.', effect: 'curse' },
    { id: 'soulwell', name: 'Soulwell', cost: 2, description: 'Damage status Bleed, Burn, dan Lightning +15%.', effect: 'status' }
  ],
  Tinkerer: [
    { id: 'overclock', name: 'Overclock Core', cost: 2, description: 'Turret +25% damage dan durasi +2 detik.', effect: 'turret' },
    { id: 'salvage', name: 'Salvage Protocol', cost: 2, description: 'Setiap 10 kill memberi +5 Embers run.', effect: 'salvage' }
  ]
};

export const PACT_BONUSES = { 'blood-tide': 0.22, 'swift-hunt': 0.18, 'endless-hunt': 0.20, 'hollow-breath': 0.18, 'no-respite': 0.15 };
export const SPIRIT_EVOLUTIONS = {
  Ifrit: 'Infernal Crown: level 10 fires a five-bolt fan and burn damage is increased.',
  Boreas: 'Absolute Zero: level 10 frost lane spans almost the whole world; bosses remain freeze-immune.',
  Raijin: 'Heaven-Splitter: level 10 lightning gains an additional chain and stronger burst.',
  Gaia: 'Worldroot: level 10 adds a fifth orbiting stone and strengthens projectile protection.'
};
