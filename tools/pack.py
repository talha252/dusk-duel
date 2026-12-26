"""Build the offline game: every file of src/ in one page.

python3 tools/pack.py          writes dist/index.html
python3 tools/pack.py FILE     writes somewhere else
"""
from base64 import b64encode
from pathlib import Path
import json
import re
import sys
root = Path(__file__).resolve().parents[1]
src = root / 'src'
out = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'dist/index.html'
version = 'v0.20.0'  # The title screen and every message take it from here.
s = (src / 'template.html').read_text()
sys.path.insert(0, str(root / 'deploy'))
sys.dont_write_bytecode = True
import guests  # noqa: E402
import reconnect  # noqa: E402
wrong = [f"{g.get('name')}: {why}" for g in guests.GUESTS if (why := guests.problem(g))]
assert not wrong, wrong
made = json.dumps(guests.GUESTS, separators=(',', ':'))
# The studio in the admin panel draws its preview with six files, which it cuts out of the page by the names above their lines:
# roster, engine, people, fighters, software and victory. What people.js and fighters.js need besides them comes along without a name of its own.
helpers = ('faces', 'clothes', 'heads', 'hair', 'arms', 'moves', 'goods', 'poses', 'reactions', 'costume', 'cloth', 'trails')
# Later files use what earlier ones define, so the order matters.
modules = [src / (name + '.js') for name in """
combat/roster combat/bot combat/techniques combat/engine online/reconnect online/online combat/modes
arenas/arena arenas/materials arenas/landmarks arenas/crowd arenas/bosphorus arenas/winter arenas/frontier arenas/dragon arenas/sakura arenas/cappadocia
arenas/egypt arenas/fjord arenas/rooftop arenas/sumela arenas/school arenas/forge
fighters/people fighters/faces fighters/clothes fighters/heads fighters/hair fighters/arms fighters/moves fighters/goods fighters/poses fighters/reactions fighters/costume fighters/cloth fighters/trails fighters/fighters scene/software fighters/victory
scene/shapes scene/effects scene/honours scene/portraits scene/world scene/showcase scene/intro menus/menu scene/soundscape
lessons/handbook lessons/drills lessons/tutorial
menus/progress menus/market menus/cards menus/receipts menus/cloud reports/usage reports/matchlog online/ranked online/lobby online/team
online/latency online/squad reports/tuning online/referee lessons/training reports/testing reports/replay
match/state scene/sounds online/competition online/pairing main match/controls match/snapshots match/loop
""".split()]
styles = [src / (name + '.css') for name in """
menus/extras menus/journey lessons/tutorial online/team menus/progress menus/edition online/reconnect fighters/victory
online/lobby menus/cards menus/market scene/intro online/ranked online/competition reports/replay
""".split()]
listed, found = {*modules, *styles}, {*src.rglob('*.js'), *src.rglob('*.css')}
assert listed == found, f'Not in the lists above, or missing: {sorted(str(p) for p in listed ^ found)}'
# All modules share one scope, so a second function of the same name would silently replace the first.
names = [name for p in modules for name in re.findall(r'^(?:async )?function (\w+)', p.read_text(), re.M)]
twice = {name for name in names if names.count(name) > 1}
assert not twice, f'Rename one of the functions that share a name: {twice}'
# The name above each file's lines tells test/lint.cjs, and anyone who reads the page, where a line comes from.
code = f"const gameVersion='{version}',networkVersion={reconnect.VERSION},madeFighters={made};\n" + '\n;\n'.join(
    f'// {p.relative_to(root).as_posix()}' + ' for fighters.js' * (p.stem in helpers) + f'\n{p.read_text()}' for p in modules) + '\n'
# src/template.html has a place for each of these, such as @CODE@. Messengers read only the top of the page, so the
# lines for link previews stay above the embedded fonts there. They leave out og:url, or some messengers would open
# that address without the invitation.
marks = {
    'VERSION': version,
    'ICON': 'data:image/png;base64,' + b64encode((src / 'icon.png').read_bytes()).decode(),
    'STYLES': ''.join(p.read_text() for p in styles),
    'CODE': code,
    'NOTICE': (src / 'fighters/MEDIAPIPE.txt').read_text(),
}
assert set(re.findall('@([A-Z]+)@', s)) == {*marks}, 'src/template.html needs exactly these marks: ' + ', '.join(marks)
s = re.sub('@([A-Z]+)@', lambda m: marks[m[1]], s)
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(s)
