#!/usr/bin/env python3
"""Optional Chromium smoke test for the one-file release (requires Python Playwright)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, shutil

ROOT = Path(__file__).resolve().parents[1]
STANDALONE = ROOT / 'dist' / 'ASHEN-OATH-0.7.0-standalone.html'
HTML = STANDALONE.read_text(encoding='utf-8')
RESULTS = {}

with sync_playwright() as p:
    executable = shutil.which('chromium') or shutil.which('chromium-browser') or shutil.which('google-chrome')
    browser = p.chromium.launch(headless=True, executable_path=executable, args=['--no-sandbox', '--disable-dev-shm-usage'])
    desktop = browser.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    desktop_errors = []
    desktop.on('console', lambda msg: desktop_errors.append(msg.text) if msg.type == 'error' else None)
    desktop.on('pageerror', lambda err: desktop_errors.append(str(err)))
    desktop.set_content(HTML, wait_until='load')
    desktop.wait_for_timeout(1000)
    RESULTS['desktop'] = desktop.evaluate("""() => ({
      title: document.title,
      version: document.getElementById('buildVersion')?.textContent,
      atlases: (() => { const g=window.ashenOath.game; return {
        Duelist:g.duelistWalkReady, Warden:!!g.heroWalkAtlases.Warden.ready,
        Hexer:!!g.heroWalkAtlases.Hexer.ready, Tinkerer:!!g.heroWalkAtlases.Tinkerer.ready,
        enemies:g.enemyMotionReady, bosses:g.bossMotionReady, spirits:g.spiritVfxReady
      }; })()
    })""")
    desktop.get_by_role('button', name='ENTER THE ASH').click()
    desktop.wait_for_timeout(180)
    desktop.get_by_role('button', name='MULAI TANPA PACT').click()
    desktop.wait_for_timeout(5500)
    desktop.evaluate("""() => {
      const g=window.ashenOath.game;
      g.s.spirits={Ifrit:2,Boreas:2,Raijin:2,Gaia:2};
      g.s.spirits={Ifrit:2,Boreas:2,Raijin:2,Gaia:2};
      g.s.deathFx.push({type:'thrall',boss:false,x:g.player.x+30,y:g.player.y,size:54,life:1.5,max:1.5,rotation:0,color:'#d6c1a4'});
      g.spawnBoss('reaper');
      for(const cue of ['quickdraw','ifrit','boreas','gaia','dash','smoke','turret','heal','soul','execution','reaper','victory']) g.audio.play(cue);
    }""")
    desktop.wait_for_timeout(400)
    for hero in ['Warden','Hexer','Tinkerer','Duelist']:
        desktop.evaluate("hero => { const g=window.ashenOath.game; g.character=hero; g.s.player.character=hero; g.render(); }", hero)
        desktop.wait_for_timeout(80)
    RESULTS['desktop']['run'] = desktop.evaluate("""() => ({mode:window.ashenOath.game.mode,time:window.ashenOath.game.s.time,
      enemies:window.ashenOath.game.s.enemies.length,boss:window.ashenOath.game.s.boss?.type,
      spirits:Object.keys(window.ashenOath.game.s.spirits),deathFx:window.ashenOath.game.s.deathFx.length,
      audio:window.ashenOath.game.audio.ctx?.state})""")
    RESULTS['desktop']['errors'] = desktop_errors

    mobile = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
    mobile_errors = []
    mobile.on('console', lambda msg: mobile_errors.append(msg.text) if msg.type == 'error' else None)
    mobile.on('pageerror', lambda err: mobile_errors.append(str(err)))
    mobile.set_content(HTML, wait_until='load')
    mobile.wait_for_timeout(900)
    RESULTS['mobile'] = mobile.evaluate("""() => ({version:document.getElementById('buildVersion')?.textContent,
      horizontalOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth})""")
    mobile.get_by_role('button', name='ENTER THE ASH').click()
    mobile.wait_for_timeout(150)
    mobile.get_by_role('button', name='MULAI TANPA PACT').click()
    mobile.wait_for_timeout(4500)
    RESULTS['mobile']['run'] = mobile.evaluate("""() => ({mode:window.ashenOath.game.mode,time:window.ashenOath.game.s.time,
      enemies:window.ashenOath.game.s.enemies.length,
      horizontalOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth})""")
    RESULTS['mobile']['errors'] = mobile_errors
    browser.close()

print(json.dumps(RESULTS, indent=2))
if RESULTS['desktop']['errors'] or RESULTS['mobile']['errors']:
    raise SystemExit('Browser smoke test reported errors.')
if RESULTS['desktop']['run']['mode'] != 'playing' or RESULTS['mobile']['run']['mode'] != 'playing':
    raise SystemExit('Run did not enter playing mode.')
if RESULTS['mobile']['horizontalOverflow'] or RESULTS['mobile']['run']['horizontalOverflow']:
    raise SystemExit('Mobile layout overflow detected.')
