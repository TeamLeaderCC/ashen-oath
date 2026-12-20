import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  CONFIG, CHARACTERS, ENEMIES, BOSSES, SPIRITS, RELICS, STAT_CARDS,
  DEMON_PRICES, PACT_DEFINITIONS, XP_TO_NEXT, conversion, SIGIL_NODES, PACT_BONUSES
} from '../data/game-data.js';
import { importSave } from '../js/persistence.js';
import { formatTime, segmentCircle } from '../js/utils.js';

test('registries and bounds exist', () => {
  assert.equal(Object.keys(CHARACTERS).length, 4);
  assert.equal(Object.keys(ENEMIES).length, 8);
  assert.equal(Object.keys(BOSSES).length, 3);
  assert.equal(Object.keys(SPIRITS).length, 4);
  assert.ok(RELICS.length >= 10);
  assert.ok(STAT_CARDS.length >= 7);
  assert.equal(DEMON_PRICES.length, 5);
  assert.equal(PACT_DEFINITIONS.length, 5);
  for (const p of PACT_DEFINITIONS) {
    assert.ok(typeof PACT_BONUSES[p.id] === 'number');
  }
});

test('XP curve checkpoints match balance spec', () => {
  let total = 0;
  for (let lv = 1; lv < 20; lv++) total += XP_TO_NEXT(lv);
  assert.equal(XP_TO_NEXT(1), 100);
  assert.equal(total, 7025);
});

test('economy conversion rates and sigil nodes are distinct', () => {
  assert.equal(conversion(10, 4, CONFIG.economy.normalDeath), 7);
  assert.equal(conversion(10, 4, CONFIG.economy.mimicDeath), 14);
  assert.equal(conversion(10, 4, CONFIG.economy.victory), 21);
  for (const [char, nodes] of Object.entries(SIGIL_NODES)) {
    assert.equal(nodes.length, 2, char);
    assert.notEqual(nodes[0].effect, nodes[1].effect);
  }
});

test('importSave preserves stats and pity and rejects malformed JSON', () => {
  const imported = importSave(JSON.stringify({
    version: 1,
    unlocked: ['Duelist', 'Warden'],
    embers: 250,
    pity: 2,
    stats: { runs: 5, wins: 1, kills: 120, bestTime: 610, bosses: 2 }
  }));
  assert.equal(imported.pity, 2);
  assert.equal(imported.stats.runs, 5);
  assert.equal(imported.stats.bestTime, 610);
  assert.throws(() => importSave('{bad json'));
  assert.throws(() => importSave(JSON.stringify({ version: 99, unlocked: [] })));
});

test('utils formatTime and segmentCircle collision', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(-10), '00:00');
  assert.equal(formatTime(1800), '30:00');
  assert.equal(segmentCircle(0, 0, 100, 0, 50, 5, 8), true);
  assert.equal(segmentCircle(0, 0, 100, 0, 50, 50, 8), false);
});

test('game.js explicitly initializes object pools and chest radius', () => {
  const src = fs.readFileSync(new URL('../js/game.js', import.meta.url), 'utf8');
  assert.ok(src.includes('this.particlePool = [];'));
  assert.ok(src.includes('this.playerShotPool = [];'));
  assert.ok(src.includes('this.enemyShotPool = [];'));
  assert.ok(src.includes('spawnChest(x, y) { this.s.chests.push({ x, y, r: 10, opened: false }); }'));
});
