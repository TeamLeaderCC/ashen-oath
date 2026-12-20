#!/usr/bin/env python3
"""Build a browser-only, single-file ASHEN OATH release from the project modules."""
from pathlib import Path
import base64
import re

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
DIST.mkdir(exist_ok=True)


def b64(path: Path) -> str:
    return base64.b64encode(path.read_bytes()).decode('ascii')


def strip_exports(source: str) -> str:
    source = re.sub(r'\bexport\s+(?=(?:const|let|var|class|function)\b)', '', source)
    source = re.sub(r'\bexport\s*\{[^}]*\}\s*;?', '', source, flags=re.S)
    return source

html = (ROOT / 'index.html').read_text(encoding='utf-8')
css = (ROOT / 'css/main.css').read_text(encoding='utf-8') + '\n' + (ROOT / 'css/ashen-overhaul.css').read_text(encoding='utf-8')
css = css.replace("url('../assets/sprites/actors-atlas.png')", f"url(data:image/png;base64,{b64(ROOT / 'assets/sprites/actors-atlas.png')})")
css = css.replace("url('../assets/sprites/title-cinematic.webp')", f"url(data:image/webp;base64,{b64(ROOT / 'assets/sprites/title-cinematic.webp')})")
html = html.replace('<link rel="icon" href="assets/sprites/favicon.svg" type="image/svg+xml" />',
                    f'<link rel="icon" href="data:image/svg+xml;base64,{b64(ROOT / "assets/sprites/favicon.svg")}" type="image/svg+xml" />')
html = html.replace('<link rel="stylesheet" href="css/main.css" />', f'<style>\n{css}\n</style>')
html = html.replace('<link rel="stylesheet" href="css/ashen-overhaul.css" />', '')
html = html.replace('<script type="module" src="js/main.js"></script>', '')

modules = [
    strip_exports((ROOT / 'data/game-data.js').read_text(encoding='utf-8')),
    strip_exports((ROOT / 'js/utils.js').read_text(encoding='utf-8')),
    strip_exports((ROOT / 'js/persistence.js').read_text(encoding='utf-8')),
    strip_exports((ROOT / 'js/audio.js').read_text(encoding='utf-8')),
    strip_exports((ROOT / 'js/ui.js').read_text(encoding='utf-8')),
]

game = (ROOT / 'js/game.js').read_text(encoding='utf-8')
game = re.sub(r'^import .*?;\s*\n', '', game, flags=re.M)
game = game.replace('export class Game', 'class Game')
game = game.replace("this.arenaImage.src='assets/sprites/ashen-arena.webp';",
                    f"this.arenaImage.src='data:image/webp;base64,{b64(ROOT / 'assets/sprites/ashen-arena.webp')}';")
game = game.replace("this.actorAtlas.src='assets/sprites/actors-atlas.png';",
                    f"this.actorAtlas.src='data:image/png;base64,{b64(ROOT / 'assets/sprites/actors-atlas.png')}';")
game = game.replace("this.duelistWalkAtlas.src='assets/sprites/duelist-walk.png';",
                    f"this.duelistWalkAtlas.src='data:image/png;base64,{b64(ROOT / 'assets/sprites/duelist-walk.png')}';")
hero_uris = {name: f"data:image/png;base64,{b64(ROOT / 'assets/sprites' / f'{name.lower()}-walk.png')}" for name in ('Warden','Hexer','Tinkerer')}
hero_map = '({Warden:' + repr(hero_uris['Warden']) + ',Hexer:' + repr(hero_uris['Hexer']) + ',Tinkerer:' + repr(hero_uris['Tinkerer']) + '})[id]'
game = game.replace("img.src=`assets/sprites/${id.toLowerCase()}-walk.png`;", f"img.src={hero_map};")
for prop, filename in [('enemyMotionAtlas','enemy-walk-atlas.png'),('bossMotionAtlas','boss-motion-atlas.png'),('spiritVfxAtlas','spirit-vfx-atlas.png')]:
    uri = f"data:image/png;base64,{b64(ROOT / 'assets/sprites' / filename)}"
    game = game.replace(f"this.{prop}.src='assets/sprites/{filename}';", f"this.{prop}.src='{uri}';")
modules.append(game)
modules.append("const ui=new UI(null); const game=new Game(ui); ui.game=game; window.ashenOath={game,version:'0.7.0',showHub:()=>game.showHub(),newRun:()=>game.startRun(game.character)};")
inline_script = '\n\n'.join(modules)
html = html.replace('</body>', f'<script type="module">\n{inline_script}\n</script>\n</body>')

out = DIST / 'ASHEN-OATH-0.7.0-standalone.html'
out.write_text(html, encoding='utf-8')
print(f'Built {out} ({out.stat().st_size:,} bytes)')
