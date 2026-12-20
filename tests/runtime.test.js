import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
import { CONFIG, ENEMIES, BOSSES } from '../data/game-data.js';
import { normalizeSave, importSave, DEFAULT_SAVE } from '../js/persistence.js';

function harness() {
  const game = Object.create(Game.prototype);
  game.mode = 'playing';
  game.s = { particles: [], playerShots: [], enemyShots: [], spirits: {}, enemies: [] };
  game.save = { settings: { reducedFlashes: false } };
  game.randomRange = (min, max) => (min + max) / 2;
  game.random = () => 0.5;
  game.particlePool = [];
  game.playerShotPool = [];
  game.enemyShotPool = [];
  return game;
}

test('runtime object pools are repaired safely when missing', () => {
  const game = harness();
  delete game.particlePool;
  delete game.playerShotPool;
  delete game.enemyShotPool;
  game.ensureObjectPools();
  assert.deepEqual(game.particlePool, []);
  assert.deepEqual(game.playerShotPool, []);
  assert.deepEqual(game.enemyShotPool, []);
});


test('spawnEnemy assigns finite world coordinates and its chase update moves toward the player', () => {
  const game = harness();
  game.s.time = 0;
  game.s.player = { x: 1100, y: 800, r: 11, hp: 80, maxHp: 80 };
  game.s.pacts = [];
  game.s.nodes = {};
  game.randomRange = (min, max) => (min + max) / 2;
  game.random = () => 0.25;
  const enemy = game.spawnEnemy('thrall');
  assert.ok(Number.isFinite(enemy.x) && Number.isFinite(enemy.y));
  assert.ok(enemy.x >= 40 && enemy.x <= CONFIG.world.width - 40);
  assert.ok(enemy.y >= 40 && enemy.y <= CONFIG.world.height - 40);
  const before = Math.hypot(enemy.x - game.player.x, enemy.y - game.player.y);
  game.updateEnemies(1 / 60);
  const after = Math.hypot(enemy.x - game.player.x, enemy.y - game.player.y);
  assert.ok(Number.isFinite(enemy.x) && Number.isFinite(enemy.y));
  assert.ok(after < before, 'chasing enemy should move closer to the player');
});




test('every registered enemy archetype spawns with finite coordinates', () => {
  const game = harness();
  game.s.time = 0;
  game.s.player = { x:1100,y:800,r:11,hp:80,maxHp:80 };
  game.s.pacts = [];
  let seed = 0.11;
  game.random = () => { seed = (seed + 0.137) % 1; return seed; };
  game.randomRange = (min, max) => (min + max) / 2;
  for (const type of Object.keys(ENEMIES)) {
    const enemy = game.spawnEnemy(type);
    assert.ok(Number.isFinite(enemy.x) && Number.isFinite(enemy.y), `${type} coordinates`);
    assert.ok(enemy.x >= 40 && enemy.x <= CONFIG.world.width - 40, `${type} x bounds`);
    assert.ok(enemy.y >= 40 && enemy.y <= CONFIG.world.height - 40, `${type} y bounds`);
  }
});

test('suspend restore re-links boss references and rejects malformed run entities', () => {
  const game = harness();
  game.character = 'Duelist';
  game.save = {};
  game.freshPlayer = () => ({ x:1100,y:800,r:11,hp:80,maxHp:80,stamina:120,maxStamina:120,speed:205,damage:10,skillCd:{1:0,2:0,3:0,4:0},dashHitIds:[],dashFrom:null,dashTo:null,character:'Duelist' });
  game.ui = { hideModal(){}, hudVisible(){}, toast(){} };
  game.persist = () => {};
  game.updateHUD = () => {};
  const boss = { id:'boss-save-1',type:'gravewarden',name:'Gravewarden',x:1300,y:900,hp:400,maxHp:900,boss:true,dead:false };
  const snapshot = {
    player:{character:'Duelist',x:'not-a-number',y:850,hp:500,maxHp:80,skillCd:{1:'bad',2:2}},
    enemies:[boss,null,{type:'thrall',x:NaN,y:10,hp:5,maxHp:10}],
    boss:{...boss},reaper:{...boss},
    playerShots:[{x:10,y:10,vx:2,vy:3,life:1,damage:2}],enemyShots:[{x:NaN,y:2,vx:1,vy:1,life:1}],
    particles:[],texts:[],orbs:[],zones:[],shrines:[],marks:[],chests:[],
    spirits:{Ifrit:99,Unknown:3},relics:['riposte','invalid'],pacts:['swift-hunt','invalid','blood-tide'],nodes:{unknown:true},
    time:300,rngState:0,log:['restored']
  };
  game.restoreRun(snapshot);
  assert.equal(game.s.player.x,CONFIG.world.width/2);
  assert.equal(game.s.player.hp,80);
  assert.equal(game.s.player.skillCd[1],0);
  assert.equal(game.s.enemies.length,1);
  assert.equal(game.s.boss,game.s.enemies[0]);
  assert.equal(game.s.reaper,game.s.enemies[0]);
  assert.equal(game.s.enemyShots.length,0);
  assert.equal(game.s.playerShots.length,1);
  assert.deepEqual(game.s.spirits,{Ifrit:10});
  assert.deepEqual(game.s.relics,['riposte']);
  assert.deepEqual(game.s.pacts,['swift-hunt','blood-tide']);
  assert.deepEqual(game.s.nodes,{});
});

test('spawnBoss creates a boss with finite world coordinates', () => {
  const game = harness();
  game.s.time = 0;
  game.s.player = { x: 1100, y: 800, r: 11, hp: 80, maxHp: 80 };
  game.s.pacts = [];
  game.s.enemies = [];
  game.s.boss = null;
  game.randomRange = (min, max) => (min + max) / 2;
  game.random = () => 0.2;
  game.pick = items => items[0];
  game.audio = { play() {} };
  game.logEvent = () => {};
  game.ui = { toast() {} };
  for (const bossType of Object.keys(BOSSES)) {
    game.s.enemies=[];game.s.boss=null;
    game.spawnBoss(bossType);
    assert.equal(game.s.enemies.length, 1);
    assert.equal(game.s.boss, game.s.enemies[0]);
    assert.ok(Number.isFinite(game.s.boss.x) && Number.isFinite(game.s.boss.y), `${bossType} coordinates`);
  }
  game.s.enemies=[];game.s.boss=null;game.s.enemyShots=[];
  game.spawnBoss('gravewarden');
  game.executeEnemyAttack(game.s.boss);
  assert.equal(game.s.enemyShots.length, 8, 'Gravewarden phase volley creates eight pooled shots');
});


test('enemy explosions can chain through regular mobs but cannot auto-kill bosses', () => {
  const game = harness();
  game.s.player = { x:1000,y:900,r:11,hp:80,maxHp:80 };
  const source = { x:100,y:100,name:'Bloat',type:'bloat' };
  const boss = { x:125,y:100,r:30,boss:true,hp:900,maxHp:900,dead:false };
  const thrall = { x:125,y:105,r:14,boss:false,hp:40,maxHp:40,dead:false };
  game.s.enemies = [source,boss,thrall];
  game.addParticle = () => {};
  game.shake = 0;
  game.damageEnemy = (enemy,damage) => { enemy.hp -= damage; };
  game.enemyHitPlayer = () => {};
  game.explosion(100,100,80,100,source);
  assert.equal(boss.hp,900,'enemy blast must not remove boss health');
  assert.ok(thrall.hp<40,'enemy blast may chain through ordinary enemies');
});

test('enemy ranged attacks create finite pooled projectiles', () => {
  const game = harness();
  game.s.player = { x: 100, y: 100, r: 11, hp: 80, maxHp: 80 };
  const archer = { x: 300, y: 300, type: 'archer', damage: 9, name: 'Archer Husk', mode: 'windup', recovery: 1.2 };
  game.s.enemies = [archer];
  game.executeEnemyAttack(archer);
  assert.equal(game.s.enemyShots.length, 1);
  const shot = game.s.enemyShots[0];
  for (const value of [shot.x,shot.y,shot.vx,shot.vy,shot.damage,shot.life]) assert.ok(Number.isFinite(value));
  assert.equal(archer.mode, 'recovery');
});

test('addParticle creates effects and reuses reclaimed particle objects', () => {
  const game = harness();
  game.addParticle(120, 90, '#d75c65', 3, 4, 80);
  assert.equal(game.s.particles.length, 3);
  const recycled = game.s.particles.pop();
  game.particlePool.push(recycled);
  game.addParticle(30, 50, '#f1d08a', 1, 2, 30);
  assert.equal(game.s.particles.length, 3);
  assert.equal(game.s.particles.at(-1), recycled);
  assert.equal(recycled.color, '#f1d08a');
});

test('player and enemy projectile spawners are capped and pool-safe', () => {
  const game = harness();
  const shot = { x: 1, y: 2, vx: 3, vy: 4, life: 1, damage: 5, r: 3 };
  assert.equal(game.spawnPlayerShot(shot), true);
  assert.equal(game.spawnEnemyProjectile(shot), true);
  assert.equal(game.s.playerShots.length, 1);
  assert.equal(game.s.enemyShots.length, 1);
  game.s.playerShots = Array.from({length:CONFIG.performance.maxProjectiles}, () => ({}));
  game.s.enemyShots = Array.from({length:CONFIG.performance.maxProjectiles}, () => ({}));
  assert.equal(game.spawnPlayerShot(shot), false);
  assert.equal(game.spawnEnemyProjectile(shot), false);
});

test('Ifrit volley uses the capped player projectile path', () => {
  const game = harness();
  game.s.spirits = { Ifrit: 1 };
  game.s.enemies = [{ x: 180, y: 100, hp: 40, maxHp: 40, dead: false }];
  game.s.player = { x: 100, y: 100, ifritCd: 0.1, gaiaShield: 0 };
  game.relicEffect = () => false;
  game.addParticle = () => {};
  game.audio = { play() {} };
  game.updateSpirits(0.2);
  assert.equal(game.s.playerShots.length, 3);
  assert.ok(game.s.playerShots.every(item => item.kind === 'fire'));
});


test('keyboard remapping rejects a key already assigned to another action', () => {
  const game = Object.create(Game.prototype);
  game.controls = { up:'w',down:'s',left:'a',right:'d',dodge:'q',interact:'e',skill1:'1',skill2:'2',skill3:'3',skill4:'4',pause:'p' };
  game.save = { settings:{screenShake:true,reducedFlashes:false,textScale:1,colorAssist:false},controls:{} };
  game.ui = { toast(){} };
  game.audio = { settings:{},applySettings(){} };
  game.applyAccessibility = () => {};
  const originalDocument = globalThis.document;
  globalThis.document = {
    querySelector(selector){const key=selector.match(/data-control="([^"]+)"/)?.[1];return {value:key==='up'?'s':game.controls[key]};},
    getElementById(id){return {value:({shakeSelect:'true',flashSelect:'false',textScale:'1',colorAssist:'false'})[id]};}
  };
  try {
    game.readSettings();
    assert.equal(game.controls.up,'w');
    assert.equal(game.controls.down,'s');
    assert.equal(new Set(Object.values(game.controls)).size,Object.keys(game.controls).length);
  } finally {
    if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;
  }
});

test('save normalization prevents invalid character selection and unsafe settings', () => {
  const normalized = normalizeSave({
    selected: 'NotACharacter', unlocked: ['Duelist','NotACharacter','Hexer'],
    embers: -400, upgrades: { vitality: 999, arsenal: -3 },
    settings: { master: 5, music: -1, sfx: 'NaN', textScale: 9 },
    controls: { up: 'w', down: 'w' },
    stats: { runs: -1, bestTime: 999999999 }
  });
  assert.equal(normalized.selected, 'Duelist');
  assert.deepEqual(normalized.unlocked, ['Duelist','Hexer']);
  assert.equal(normalized.embers, 0);
  assert.equal(normalized.upgrades.vitality, 50);
  assert.equal(normalized.upgrades.arsenal, 0);
  assert.equal(normalized.settings.master, 1);
  assert.equal(normalized.settings.music, 0);
  assert.equal(normalized.settings.sfx, DEFAULT_SAVE.settings.sfx);
  assert.equal(normalized.settings.textScale, 1);
  assert.notEqual(normalized.controls.up, normalized.controls.down);
  assert.equal(normalized.stats.runs, 0);
});

test('save import rejects unsupported versions and normalizes supported payloads', () => {
  assert.throws(() => importSave('{"version":4,"unlocked":[]}'), /tidak valid/i);
  const imported = importSave(JSON.stringify({version:1,unlocked:['Duelist','Warden'],selected:'Warden',embers:25}));
  assert.equal(imported.selected, 'Warden');
  assert.equal(imported.embers, 25);
  assert.equal(imported.settings.master, DEFAULT_SAVE.settings.master);
});
