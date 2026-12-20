import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const game = readFileSync(resolve(root, 'js/game.js'), 'utf8');
const ui = readFileSync(resolve(root, 'js/ui.js'), 'utf8');
const css = readFileSync(resolve(root, 'css/ashen-overhaul.css'), 'utf8');

test('0.7 title screen is an immersive cinematic entry with no prototype feature-card copy', () => {
  assert.match(game, /class="title-screen"/);
  assert.match(game, /class="title-cinematic"/);
  assert.match(game, /ENTER THE ASH/);
  assert.match(game, /THE ASHEN REFUGE AWAITS/);
  assert.doesNotMatch(game, /PRECISION COMBAT<\/h3>.*BUILD YOUR OATH/s);
  assert.match(css, /\.title-mode \.modal-shell[\s\S]*?width:min\(1320px/);
});

test('cinematic title artwork is packaged in the modular app and has a non-empty image payload', () => {
  const art = resolve(root, 'assets/sprites/title-cinematic.webp');
  assert.equal(existsSync(art), true);
  assert.ok(readFileSync(art).length > 100_000);
  assert.match(css, /title-cinematic\.webp/);
});

test('hunter roster uses distinct atlas positions for all four playable characters', () => {
  assert.match(game, /--portrait-position:\$\{i\*100\/3\}%/);
  assert.match(css, /background-position:var\(--portrait-position,0%\) 0/);
  assert.match(game, /class=\"roster-card \${selected\?/);
  assert.match(game, /Object\.values\(CHARACTERS\)/);
});

test('combat kit presents five distinct illustrated, dynamically remapped abilities', () => {
  assert.equal((html.match(/class="kit-emblem /g) || []).length, 5);
  assert.equal((html.match(/data-game-action=/g) || []).length, 5);
  assert.match(ui, /COMBAT KIT|ARSENAL/);
  assert.match(css, /\.combat-panel \.kit-row/);
});

test('title mode is removed when the title modal is closed or another modal opens', () => {
  assert.match(ui, /this\.root\.classList\.remove\('title-mode'\)/);
  assert.match(ui, /document\.body\.classList\.remove\('menu-open'\)/);
  assert.match(game, /this\.ui\.root\.classList\.add\('title-mode'\)/);
});

test('0.7 edition version is consistent in browser entrypoint and bootstrap', () => {
  assert.match(html,/v0\.7\.0 · OATHBOUND EDITION/);
  const main=readFileSync(resolve(root,'js/main.js'),'utf8');
  assert.match(main,/version:'0\.7\.0'/);
});
