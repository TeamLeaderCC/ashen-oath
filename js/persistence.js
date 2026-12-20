const KEY = 'ashen-oath-save-v1';
const CHARACTER_IDS = ['Duelist','Warden','Hexer','Tinkerer'];
const DEFAULT = {
  version: 1,
  embers: 0,
  mimicUnlocked: false,
  unlocked: ['Duelist'],
  selected: 'Duelist',
  upgrades: { vitality: 0, arsenal: 0, fortune: 0 },
  settings: { master: 0.65, music: 0.25, sfx: 0.75, screenShake: true, reducedFlashes: false, textScale: 1, colorAssist: false },
  controls: { up:'w', down:'s', left:'a', right:'d', dodge:'q', interact:'e', skill1:'1', skill2:'2', skill3:'3', skill4:'4', pause:'p' },
  stats: { runs: 0, wins: 0, kills: 0, bestTime: 0, bosses: 0 },
  pity: 0,
  tutorialSeen: false,
  suspend: null
};

const clone = value => JSON.parse(JSON.stringify(value));
const finite = (value, fallback, min=0, max=1e9) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const bool = (value, fallback=false) => typeof value === 'boolean' ? value : fallback;

function normalizeSave(input) {
  const raw = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const unlockedRaw = Array.isArray(raw.unlocked) ? raw.unlocked : ['Duelist'];
  const unlocked = [...new Set(unlockedRaw.filter(id => CHARACTER_IDS.includes(id)))];
  if (!unlocked.includes('Duelist')) unlocked.unshift('Duelist');
  const selected = unlocked.includes(raw.selected) ? raw.selected : 'Duelist';
  const upgradesRaw = raw.upgrades && typeof raw.upgrades === 'object' ? raw.upgrades : {};
  const settingsRaw = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const statsRaw = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  const controlsRaw = raw.controls && typeof raw.controls === 'object' ? raw.controls : {};
  const controls = {};
  const used = new Set();
  const defaults = Object.values(DEFAULT.controls);
  for (const [action, fallback] of Object.entries(DEFAULT.controls)) {
    const candidate = typeof controlsRaw[action] === 'string' ? controlsRaw[action].trim().toLowerCase() : '';
    let valid = candidate.length === 1 && !used.has(candidate) ? candidate : '';
    if (!valid && !used.has(fallback)) valid = fallback;
    if (!valid) valid = defaults.find(key => !used.has(key)) || action.slice(0,1);
    controls[action] = valid;
    used.add(valid);
  }
  const suspend = raw.suspend && typeof raw.suspend === 'object' && raw.suspend.player && typeof raw.suspend.player === 'object'
    ? raw.suspend : null;
  const textScale = [1,1.15,1.3].includes(Number(settingsRaw.textScale)) ? Number(settingsRaw.textScale) : 1;
  return {
    ...clone(DEFAULT),
    version: 1,
    embers: Math.floor(finite(raw.embers, 0, 0, 1e9)),
    mimicUnlocked: bool(raw.mimicUnlocked),
    unlocked,
    selected,
    upgrades: {
      vitality: Math.floor(finite(upgradesRaw.vitality, 0, 0, 50)),
      arsenal: Math.floor(finite(upgradesRaw.arsenal, 0, 0, 50)),
      fortune: Math.floor(finite(upgradesRaw.fortune, 0, 0, 50))
    },
    settings: {
      master: finite(settingsRaw.master, DEFAULT.settings.master, 0, 1),
      music: finite(settingsRaw.music, DEFAULT.settings.music, 0, 1),
      sfx: finite(settingsRaw.sfx, DEFAULT.settings.sfx, 0, 1),
      screenShake: bool(settingsRaw.screenShake, true),
      reducedFlashes: bool(settingsRaw.reducedFlashes, false),
      textScale,
      colorAssist: bool(settingsRaw.colorAssist, false)
    },
    controls,
    stats: {
      runs: Math.floor(finite(statsRaw.runs, 0, 0, 1e9)),
      wins: Math.floor(finite(statsRaw.wins, 0, 0, 1e9)),
      kills: Math.floor(finite(statsRaw.kills, 0, 0, 1e9)),
      bestTime: finite(statsRaw.bestTime, 0, 0, 1e7),
      bosses: Math.floor(finite(statsRaw.bosses, 0, 0, 1e9))
    },
    pity: Math.floor(finite(raw.pity, 0, 0, 2)),
    tutorialSeen: bool(raw.tutorialSeen),
    suspend
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return clone(DEFAULT);
    return normalizeSave(JSON.parse(raw));
  } catch {
    return clone(DEFAULT);
  }
}

export function saveGame(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(normalizeSave(data)));
    return true;
  } catch {
    return false;
  }
}

export function clearSuspend(save) { save.suspend = null; saveGame(save); }
export function exportSave(save) { return JSON.stringify(normalizeSave(save), null, 2); }

export function importSave(text) {
  const obj = JSON.parse(text);
  if (!obj || typeof obj !== 'object' || obj.version !== 1 || !Array.isArray(obj.unlocked)) {
    throw new Error('File save tidak valid.');
  }
  return normalizeSave(obj);
}

export { DEFAULT as DEFAULT_SAVE, KEY as SAVE_KEY, normalizeSave };
