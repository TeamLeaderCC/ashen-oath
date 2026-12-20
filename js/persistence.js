const KEY = 'ashen-oath-save-v1';
const DEFAULT = {
  version: 1,
  embers: 0,
  mimicUnlocked: false,
  unlocked: ['Duelist'],
  selected: 'Duelist',
  upgrades: { vitality: 0, arsenal: 0, fortune: 0 },
  settings: {
    master: 0.65,
    music: 0.25,
    sfx: 0.75,
    screenShake: true,
    reducedFlashes: false,
    textScale: 1,
    colorAssist: false
  },
  controls: {
    up: 'w', down: 's', left: 'a', right: 'd',
    dodge: 'q', interact: 'e',
    skill1: '1', skill2: '2', skill3: '3', skill4: '4',
    pause: 'p'
  },
  stats: { runs: 0, wins: 0, kills: 0, bestTime: 0, bosses: 0 },
  pity: 0,
  tutorialSeen: false,
  suspend: null
};

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return structuredClone(DEFAULT);
    return {
      ...structuredClone(DEFAULT),
      ...parsed,
      unlocked: Array.isArray(parsed.unlocked) && parsed.unlocked.length ? parsed.unlocked : ['Duelist'],
      upgrades: { ...DEFAULT.upgrades, ...(parsed.upgrades || {}) },
      settings: { ...DEFAULT.settings, ...(parsed.settings || {}) },
      controls: { ...DEFAULT.controls, ...(parsed.controls || {}) },
      stats: { ...DEFAULT.stats, ...(parsed.stats || {}) },
      pity: Number.isFinite(parsed.pity) ? parsed.pity : DEFAULT.pity
    };
  } catch {
    return structuredClone(DEFAULT);
  }
}

export function saveGame(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearSuspend(save) {
  save.suspend = null;
  saveGame(save);
}

export function exportSave(save) {
  return JSON.stringify(save, null, 2);
}

export function importSave(text) {
  const obj = JSON.parse(text);
  if (!obj || obj.version !== 1 || !Array.isArray(obj.unlocked)) {
    throw new Error('File save tidak valid.');
  }
  return {
    ...structuredClone(DEFAULT),
    ...obj,
    unlocked: obj.unlocked.length ? obj.unlocked : ['Duelist'],
    upgrades: { ...DEFAULT.upgrades, ...(obj.upgrades || {}) },
    settings: { ...DEFAULT.settings, ...(obj.settings || {}) },
    controls: { ...DEFAULT.controls, ...(obj.controls || {}) },
    stats: { ...DEFAULT.stats, ...(obj.stats || {}) },
    pity: Number.isFinite(obj.pity) ? obj.pity : DEFAULT.pity
  };
}
