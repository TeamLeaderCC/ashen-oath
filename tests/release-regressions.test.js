import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Game } from '../js/game.js';
import { CONFIG } from '../data/game-data.js';
import { DEFAULT_SAVE } from '../js/persistence.js';

function minimalGame() {
  const game = Object.create(Game.prototype);
  game.mode = 'playing';
  game.character = 'Duelist';
  game.s = { time: 0, player: { curseTimer: 0, hp: 80, maxHp: 80, invuln: 0 }, particles: [], playerShots: [], enemyShots: [], enemies: [], spirits: {}, pacts: [] };
  game.ensureObjectPools = () => {};
  game.updateHUD = () => {};
  game.audio = { play() {}, applySettings() {} };
  game.ui = { toast() {} };
  game.persist = () => {};
  return game;
}

test('a terminal event stops the rest of the simulation tick immediately', () => {
  const game = minimalGame();
  game.updateRunEvents = () => { game.mode = 'death'; };
  game.updatePlayer = () => assert.fail('player update must not run after a terminal event');
  game.update(.016);
  assert.equal(game.mode, 'death');
  assert.ok(Math.abs(game.s.time - .016) < 1e-9);
});

test('enemy hits after the run ends cannot mutate player health', () => {
  const game = minimalGame();
  game.mode = 'victory';
  const before = game.s.player.hp;
  assert.equal(game.enemyHitPlayer({ name: 'late hit' }, 100, 'late hit'), false);
  assert.equal(game.s.player.hp, before);
});

test('permanent upgrades stop at rank 50 and unknown upgrade IDs are ignored', () => {
  const game = minimalGame();
  game.save = { embers: 100000, upgrades: { vitality: 50, arsenal: 0, fortune: 0 } };
  game.showHub = () => {};
  game.buyUpgrade('vitality');
  assert.equal(game.save.embers, 100000);
  assert.equal(game.save.upgrades.vitality, 50);
  game.buyUpgrade('unknown');
  assert.equal(game.save.embers, 100000);
  game.buyUpgrade('arsenal');
  assert.equal(game.save.upgrades.arsenal, 1);
  assert.equal(game.save.embers, 99870);
});

test('save import updates live controls, audio, accessibility and rejects oversized files', async () => {
  const game = minimalGame();
  let persisted = false, shown = false, applied = false;
  game.save = structuredClone(DEFAULT_SAVE);
  game.controls = { ...DEFAULT_SAVE.controls };
  game.audio = { settings: {}, applySettings() { applied = true; } };
  game.persist = () => { persisted = true; };
  game.showTitle = () => { shown = true; };
  game.applyAccessibility = () => {};
  const originalDocument = globalThis.document;
  globalThis.document = { getElementById: () => ({ value: 'selected-file' }) };
  try {
    const imported = structuredClone(DEFAULT_SAVE);
    imported.embers = 321;
    imported.controls.dodge = 'k';
    imported.settings.master = .2;
    const payload = JSON.stringify(imported);
    await game.importSaveFile({ size: payload.length, text: async () => payload });
    assert.equal(game.save.embers, 321);
    assert.equal(game.controls.dodge, 'k');
    assert.equal(game.audio.settings.master, .2);
    assert.equal(applied, true);
    assert.equal(persisted, true);
    assert.equal(shown, true);
    persisted = false;
    await game.importSaveFile({ size: 300000, text: async () => { throw new Error('should not read oversized file'); } });
    assert.equal(persisted, false);
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
});

test('Duelist directional animation atlas is a 4x4 RGBA sheet and is included in the app', async () => {
  const asset = await readFile(new URL('../assets/sprites/duelist-walk.png', import.meta.url));
  assert.equal(asset.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(asset.readUInt32BE(16), 256);
  assert.equal(asset.readUInt32BE(20), 256);
  const game = await readFile(new URL('../js/game.js', import.meta.url), 'utf8');
  const builder = await readFile(new URL('../scripts/build-standalone.py', import.meta.url), 'utf8');
  assert.match(game, /duelistWalkAtlas\.src='assets\/sprites\/duelist-walk\.png'/);
  assert.match(builder, /duelist-walk\.png/);
});

test('defeating an older boss cannot clear the active boss HUD reference', () => {
  const game = minimalGame();
  const active = { id: 'boss-reaper', type: 'reaper', boss: true, dead: false };
  const older = { id: 'boss-gravewarden', type: 'gravewarden', boss: true, dead: false, hunted: false };
  game.s.boss = active;
  game.s.bossesDefeated = 0;
  game.s.sigil = 0;
  game.s.ap = 0;
  game.s.runEmbers = 0;
  game.s.kills = 0;
  game.s.stageKills = 0;
  game.s.nodes = {};
  game.spawnMark = () => {};
  game.logEvent = () => {};
  game.addParticle = () => {};
  game.killEnemy(older);
  assert.equal(older.dead, true);
  assert.equal(game.s.boss, active);
  assert.equal(game.s.bossesDefeated, 1);
});

test('fixed 3:2 arena viewport reveals the full courtyard without camera cropping', () => {
  const game = minimalGame();
  game.W = CONFIG.canvas.width;
  game.H = CONFIG.canvas.height;
  game.s.player = { x: CONFIG.world.width / 2, y: CONFIG.world.height / 2 };
  assert.equal(CONFIG.world.width, CONFIG.canvas.width);
  assert.equal(CONFIG.world.height, CONFIG.canvas.height);
  assert.deepEqual(game.camera(), { x: 0, y: 0 });
});

test('enemy and XP-orb collections are hard-capped under sustained horde pressure', () => {
  const game = minimalGame();
  game.s.enemies = Array.from({ length: CONFIG.performance.maxEnemies }, (_, i) => ({ id: `mob-${i}`, type: 'thrall', x: 40 + (i % 20) * 10, y: 40 + Math.floor(i / 20) * 10, hp: 10, maxHp: 10, dead: false, boss: false }));
  game.s.orbs = Array.from({ length: CONFIG.performance.maxEnemies * 3 }, (_, i) => ({ x: i, y: i, value: 1, r: 4, life: 50 }));
  game.randomRange = (a, b) => (a + b) / 2;
  game.random = () => .25;
  game.s.time = 0;
  game.s.pacts = [];
  assert.equal(game.spawnEnemy('thrall'), null);
  game.spawnOrb(480, 320, 10);
  assert.equal(game.s.orbs.length, CONFIG.performance.maxEnemies * 3);
  assert.equal(game.s.orbs.at(-1).value, 10);
});

test('boss arrival preserves the absolute enemy cap by replacing the farthest common mob', () => {
  const game = minimalGame();
  game.s.runSeed = 123;
  game.s.time = 300;
  game.s.enemies = Array.from({ length: CONFIG.performance.maxEnemies }, (_, i) => ({ id: `mob-${i}`, type: 'thrall', x: i === 0 ? 40 : 480 + (i % 10), y: i === 0 ? 40 : 320 + (i % 10), hp: 10, maxHp: 10, dead: false, boss: false }));
  game.s.pacts = [];
  game.player.x = 480;
  game.player.y = 320;
  game.audio = { play() {} };
  game.ui = { toast() {} };
  game.logEvent = () => {};
  game.spawnBoss('reaper');
  const boss = game.s.boss;
  assert.equal(boss.type, 'reaper');
  assert.equal(game.s.enemies.length, CONFIG.performance.maxEnemies);
  assert.ok(game.s.enemies.some(e => e === boss));
  assert.ok(!game.s.enemies.some(e => e.id === 'mob-0'));
});

test('friendly area damage stops iterating after a Reaper kill ends the run', () => {
  const game = minimalGame();
  const reaper = { id: 'r', x: 480, y: 320, r: 30, hp: 1, maxHp: 100, dead: false, boss: true };
  const other = { id: 'm', x: 490, y: 320, r: 14, hp: 100, maxHp: 100, dead: false, boss: false };
  game.s.enemies = [reaper, other];
  game.addParticle = () => {};
  game.damageEnemy = (enemy) => { game.damageCalls = (game.damageCalls || 0) + 1; if (enemy === reaper) game.mode = 'victory'; };
  game.friendlyExplosion(480, 320, 80, 999);
  assert.equal(game.damageCalls, 1);
});

test('projectile simulation returns immediately if a player shot ends the run', () => {
  const game = minimalGame();
  const reaper = { id: 'r', x: 20, y: 20, r: 10, hp: 1, maxHp: 100, dead: false, boss: true };
  game.s.enemies = [reaper];
  game.s.playerShots = [{ x: 10, y: 20, px: 9, py: 20, vx: 10, vy: 0, damage: 10, life: 1, r: 2, kind: 'bullet', color: '#fff' }];
  game.s.enemyShots = [{ x: 200, y: 200, px: 199, py: 200, vx: 1, vy: 0, damage: 1, life: 3, r: 3, kind: 'arrow', color: '#fff' }];
  game.s.orbs = [{ x: 300, y: 300, value: 5, r: 4, life: 20 }];
  game.particlePool = [];
  game.playerShotPool = [];
  game.enemyShotPool = [];
  game.addParticle = () => {};
  game.damageEnemy = () => { game.mode = 'victory'; };
  game.updateProjectiles(.016);
  assert.equal(game.mode, 'victory');
  assert.equal(game.s.enemyShots[0].x, 200);
  assert.equal(game.s.orbs[0].life, 20);
});

test('base actor atlas remains a transparent 4x3 grid of 128px character cells', async () => {
  const { readFile } = await import('node:fs/promises');
  const atlas = await readFile(new URL('../assets/sprites/actors-atlas.png', import.meta.url));
  assert.equal(atlas.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(atlas.readUInt32BE(16),512);
  assert.equal(atlas.readUInt32BE(20),384);
  assert.match((await readFile(new URL('../js/game.js', import.meta.url),'utf8')), /enemyRows=\{thrall:0/);
});

test('premium desktop combat dock exposes five actionable game controls and 3:2 canvas', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../index.html', import.meta.url),'utf8');
  const data = await readFile(new URL('../data/game-data.js', import.meta.url),'utf8');
  assert.equal((html.match(/data-game-action=/g)||[]).length,5);
  assert.match(html,/width="960" height="640"/);
  assert.match(data,/canvas: \{ width: 960, height: 640 \}/);
});
