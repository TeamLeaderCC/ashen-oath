import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONFIG, CHARACTERS, ENEMIES, BOSSES, SPIRITS, RELICS, STAT_CARDS,
  DEMON_PRICES, XP_TO_NEXT, conversion, PACT_BONUSES, SIGIL_NODES
} from '../data/game-data.js';
import { Game } from '../js/game.js';

test('XP curve matches the approved progression checkpoints', () => {
  assert.deepEqual([1,2,3,4,5,9,14,19].map(XP_TO_NEXT), [100,125,150,200,225,350,500,650]);
  let total = 0;
  for (let level=1; level<=19; level++) total += XP_TO_NEXT(level);
  assert.equal(total, 7025);
});

test('AP/Sigil conversion is 50%, 100%, and 150%', () => {
  assert.equal(conversion(10, 4, CONFIG.economy.normalDeath), 7);
  assert.equal(conversion(10, 4, CONFIG.economy.mimicDeath), 14);
  assert.equal(conversion(10, 4, CONFIG.economy.victory), 21);
});

test('run timeline has six five-minute stages, shrine windows, and five pre-Reaper bosses', () => {
  assert.equal(CONFIG.run.duration, 1800);
  assert.equal(CONFIG.run.stageSeconds, 300);
  assert.deepEqual(CONFIG.run.bossTimes, [300,600,900,1200,1500]);
  assert.equal(CONFIG.run.shrineMin, 150);
  assert.equal(CONFIG.run.shrineMax, 255);
  assert.equal(CONFIG.run.shrineLife, 60);
  assert.equal(CONFIG.run.shrineHold, 1.5);
});

test('all requested character, enemy, boss, Spirit and relic data registries exist', () => {
  assert.deepEqual(Object.keys(CHARACTERS).sort(), ['Duelist','Hexer','Tinkerer','Warden'].sort());
  assert.equal(Object.keys(ENEMIES).length, 8);
  assert.deepEqual(Object.keys(BOSSES).sort(), ['gravewarden','matriarch','reaper'].sort());
  assert.deepEqual(Object.keys(SPIRITS).sort(), ['Boreas','Gaia','Ifrit','Raijin'].sort());
  assert.ok(RELICS.length >= 10);
  assert.ok(STAT_CARDS.length >= 7);
  assert.equal(DEMON_PRICES.length, 5);
});

test('every character has two exclusive and uniquely named Sigil nodes', () => {
  const ids = Object.values(SIGIL_NODES).flat().map(node => node.id);
  assert.equal(Object.keys(SIGIL_NODES).length, 4);
  for (const [character, nodes] of Object.entries(SIGIL_NODES)) {
    assert.equal(nodes.length, 2, `${character} should have two nodes`);
    for (const node of nodes) {
      assert.ok(node.cost > 0);
      assert.ok(node.description.length > 0);
    }
  }
  assert.equal(new Set(ids).size, ids.length);
});

test('Pact bonuses are positive and bounded to the authored list', () => {
  assert.deepEqual(Object.keys(PACT_BONUSES).sort(), ['blood-tide','endless-hunt','hollow-breath','no-respite','swift-hunt'].sort());
  for (const value of Object.values(PACT_BONUSES)) assert.ok(value > 0 && value <= 0.25);
});

test('Silence price uses the run RNG rather than Math.random', () => {
  const silence = DEMON_PRICES.find(price => price.id === 'silence');
  const fakeGame = { level: 10, curses: { silenced: 0 }, random: () => 0.99 };
  silence.apply(fakeGame);
  assert.equal(fakeGame.curses.silenced, 4);
});

test('root Vercel entrypoint references existing relative files', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /href="assets\/sprites\/favicon\.svg"/);
  assert.match(html, /href="css\/main\.css"/);
  assert.match(html, /href="css\/ashen-overhaul\.css"/);
  assert.match(html, /src="js\/main\.js"/);
  for (const path of ['../assets/sprites/favicon.svg','../assets/sprites/ashen-arena.webp','../assets/sprites/actors-atlas.png','../css/main.css','../css/ashen-overhaul.css','../js/main.js','../js/game.js','../js/ui.js','../js/audio.js','../js/persistence.js','../data/game-data.js']) {
    await readFile(new URL(path, import.meta.url));
  }
});


test('Deep Lungs upgrades the live stamina fields used by the game', () => {
  const card = STAT_CARDS.find(item => item.id === 'stamina');
  const player = { maxStamina: 120, stamina: 90, staRegen: 12 };
  card.apply(player);
  assert.equal(player.maxStamina, 135);
  assert.equal(player.stamina, 105);
  assert.equal(player.staRegen, 13);
  assert.equal('maxSta' in player, false);
});

test('buying each character-exclusive Sigil node applies its gameplay effect', () => {
  const cases = [
    ['Duelist', 'bloodcraft', s => assert.equal(s.bleedBonus, 1.25)],
    ['Duelist', 'quickstep', s => { assert.equal(s.player.maxStamina, 130); assert.equal(s.dodgeCostMultiplier, .85); }],
    ['Warden', 'bulwark', s => assert.equal(s.damageReductionBonus, .10)],
    ['Warden', 'ironmarch', s => { assert.equal(s.player.maxHp, 140); assert.equal(s.ironMarchDamage, 1.08); }],
    ['Hexer', 'cursecraft', s => assert.equal(s.curseBonus, 1.2)],
    ['Hexer', 'soulwell', s => assert.equal(s.statusBonus, 1.15)],
    ['Tinkerer', 'overclock', s => { assert.equal(s.player.turretPermanent, 1.25); assert.equal(s.player.turretDurationBonus, 2); }],
    ['Tinkerer', 'salvage', s => assert.equal(s.salvage, true)]
  ];
  for (const [character, nodeId, verify] of cases) {
    const game = Object.create(Game.prototype);
    game.character = character;
    game.s = { sigil: 2, nodes: {}, shrines: [], player: { maxStamina: 120, stamina: 100, maxHp: 125, hp: 100, turretPermanent: 1, turretDurationBonus: 0 } };
    game.audio = { play() {} };
    game.openShrine = () => {};
    game.buySigilNode(nodeId);
    assert.equal(game.s.sigil, 0, `${character}/${nodeId} spends its cost`);
    assert.equal(game.s.nodes[nodeId], true, `${character}/${nodeId} is owned`);
    verify(game.s);
  }
});

test('Blood Price cannot reduce a character below 35 max HP and records reversible penalty', () => {
  const price = DEMON_PRICES.find(item => item.id === 'blood');
  const game = { player: { maxHp: 80, hp: 70, curseHpPenalty: 0 } };
  price.apply(game);
  assert.equal(game.player.maxHp, 56);
  assert.equal(game.player.hp, 56);
  assert.equal(game.player.curseHpPenalty, 24);
});


test('all relative JavaScript imports resolve to packaged files', async () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const jsFiles = [
    'js/main.js', 'js/game.js', 'js/ui.js', 'js/audio.js', 'js/persistence.js', 'js/utils.js', 'data/game-data.js'
  ];
  for (const file of jsFiles) {
    const source = await readFile(resolve(root, file), 'utf8');
    const importPaths = [...source.matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+)['"]/g)].map(match => match[1]);
    for (const importPath of importPaths) {
      const target = resolve(dirname(resolve(root, file)), importPath);
      await readFile(target);
    }
  }
});

test('release metadata is consistent at 0.7.0 Oathbound Edition', async () => {
  assert.equal(CONFIG.version, '0.7.0');
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.version, '0.7.0');
});
