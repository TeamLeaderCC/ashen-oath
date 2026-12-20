import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const png = async name => readFile(resolve(root, 'assets/sprites', name));
const dims = data => ({ width:data.readUInt32BE(16), height:data.readUInt32BE(20), signature:data.toString('hex',0,8) });

test('all four playable hunters have a 4x4 64px directional motion sheet', async () => {
  for (const name of ['duelist-walk.png','warden-walk.png','hexer-walk.png','tinkerer-walk.png']) {
    const meta=dims(await png(name));
    assert.equal(meta.signature,'89504e470d0a1a0a',name);
    assert.deepEqual([meta.width,meta.height],[256,256],name);
  }
});

test('enemy, boss and Spirit VFX atlases match their row/frame layouts', async () => {
  assert.deepEqual([dims(await png('enemy-walk-atlas.png')).width,dims(await png('enemy-walk-atlas.png')).height],[256,512]);
  assert.deepEqual([dims(await png('boss-motion-atlas.png')).width,dims(await png('boss-motion-atlas.png')).height],[256,192]);
  assert.deepEqual([dims(await png('spirit-vfx-atlas.png')).width,dims(await png('spirit-vfx-atlas.png')).height],[256,256]);
});

test('renderer consumes hero, enemy, boss and elemental motion atlases', async () => {
  const game=await readFile(resolve(root,'js/game.js'),'utf8');
  assert.match(game,/heroWalkAtlases=\{Duelist:this\.duelistWalkAtlas\}/);
  assert.match(game,/enemyMotionAtlas\.src='assets\/sprites\/enemy-walk-atlas\.png'/);
  assert.match(game,/bossMotionAtlas\.src='assets\/sprites\/boss-motion-atlas\.png'/);
  assert.match(game,/spiritVfxAtlas\.src='assets\/sprites\/spirit-vfx-atlas\.png'/);
  assert.match(game,/drawSpiritEffects\(c,p,s\)/);
  assert.match(game,/bossRows=\{gravewarden:0,matriarch:1,reaper:2\}/);
});

test('class-specific weapon rendering and combat animation states exist', async () => {
  const game=await readFile(resolve(root,'js/game.js'),'utf8');
  for (const id of ['Duelist','Warden','Hexer','Tinkerer']) assert.ok(game.includes(`this.character==='${id}'`),id);
  assert.match(game,/attackAnim=Math\.max\(0/);
  assert.match(game,/p\.attackAnim=\.18/);
  assert.match(game,/p\.daggerFlash=\.19/);
  assert.match(game,/this\.audio\.play\('dash'\)/);
});

test('procedural audio includes layered score and named ability sound design', async () => {
  const audio=await readFile(resolve(root,'js/audio.js'),'utf8');
  for (const name of ['quickdraw','ifrit','boreas','gaia','dash','smoke','turret','heal','soul','execution','reaper']) assert.ok(audio.includes(`case'${name}'`),name);
  assert.match(audio,/_ambientBed\(\)/);
  assert.match(audio,/_musicTick\(\)/);
  assert.match(audio,/this\.reaperMood/);
  assert.match(audio,/createDynamicsCompressor/);
});

test('standalone builder embeds every 0.7 animation and Spirit VFX atlas', async () => {
  const build=await readFile(resolve(root,'scripts/build-standalone.py'),'utf8');
  assert.match(build,/hero_uris/);
  for (const name of ['enemy-walk-atlas.png','boss-motion-atlas.png','spirit-vfx-atlas.png']) assert.ok(build.includes(name),name);
  assert.match(build,/Warden/);assert.match(build,/Hexer/);assert.match(build,/Tinkerer/);
});


test('enemy defeat creates a bounded dissolve effect record for the render pass', async () => {
  const { Game } = await import('../js/game.js');
  const game=Object.create(Game.prototype);
  game.mode='playing';
  game.s={kills:0,stageKills:0,deathFx:[],nodes:{},pacts:[],chests:[],orbs:[],eliteKills:0,runEmbers:0,player:{hp:80,maxHp:80}};
  game.addParticle=()=>{};game.spawnOrb=()=>true;game.relicEffect=()=>false;
  game.random=()=>.99;game.logEvent=()=>{};game.spawnChest=()=>{};
  const enemy={id:'thrall-death',type:'thrall',x:140,y:180,hp:0,maxHp:35,dead:false,boss:false,elite:false,hunted:false,xp:8,color:'#bcae9b'};
  game.killEnemy(enemy);
  assert.equal(enemy.dead,true);
  assert.equal(game.s.deathFx.length,1);
  assert.equal(game.s.deathFx[0].type,'thrall');
  assert.ok(game.s.deathFx[0].life>0);
});
