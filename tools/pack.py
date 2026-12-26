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
version = 'v0.17.0'  # The title screen and every message take it from here.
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
helpers = ('clothes', 'heads', 'hair', 'arms', 'moves', 'goods', 'poses', 'costume', 'cloth', 'trails')
# Later files use what earlier ones define, so the order matters.
modules = [src / (name + '.js') for name in """
combat/roster combat/bot combat/techniques combat/engine online/reconnect online/online combat/modes
arenas/arena arenas/bosphorus arenas/winter arenas/frontier arenas/dragon arenas/sakura arenas/cappadocia
arenas/egypt arenas/fjord arenas/rooftop arenas/sumela arenas/school arenas/forge
fighters/people fighters/clothes fighters/heads fighters/hair fighters/arms fighters/moves fighters/goods fighters/poses fighters/costume fighters/cloth fighters/trails fighters/fighters scene/software fighters/victory
scene/shapes scene/effects scene/honours scene/portraits scene/world scene/showcase scene/intro menus/menu scene/soundscape
lessons/handbook lessons/drills lessons/tutorial
menus/progress menus/market menus/cards menus/cloud reports/usage reports/matchlog online/ranked online/lobby online/team
online/latency online/squad reports/tuning online/referee lessons/training reports/testing
match/state scene/sounds main match/controls match/snapshots match/loop
""".split()]
styles = [src / (name + '.css') for name in """
menus/extras menus/journey lessons/tutorial online/team menus/progress menus/edition online/reconnect fighters/victory
online/lobby menus/cards menus/market scene/intro online/ranked
""".split()]
listed, found = {*modules, *styles}, {*src.rglob('*.js'), *src.rglob('*.css')}
assert listed == found, f'Not in the lists above, or missing: {sorted(str(p) for p in listed ^ found)}'
# All modules share one scope, so a second function of the same name would silently replace the first.
names = [name for p in modules for name in re.findall(r'^(?:async )?function (\w+)', p.read_text(), re.M)]
twice = {name for name in names if names.count(name) > 1}
assert not twice, f'Rename one of the functions that share a name: {twice}'
a, b = s.index('// World units are metres.'), s.index('</script>\n<!-- LICENSES')
# The name above each file's lines tells test/lint.cjs, and anyone who reads the page, where a line comes from.
s = s[:a] + f"const gameVersion='{version}',networkVersion={reconnect.VERSION},madeFighters={made};\n" + '\n;\n'.join(
    f'// {p.relative_to(root).as_posix()}' + ' for fighters.js' * (p.stem in helpers) + f'\n{p.read_text()}' for p in modules) + '\n' + s[b:]

def replace(old, new):
    global s
    assert s.count(old) == 1, old
    s = s.replace(old, new)

replace('</style></head>', ''.join(p.read_text() for p in styles) + '</style></head>')
replace('\n-->\n</body>', '\n\n' + (src / 'fighters/MEDIAPIPE.txt').read_text() + '\n-->\n</body>')
# Messengers read only the top of the page, so keep this above the embedded fonts. They need a public
# address for the picture. Leave out og:url, or some would open that address without the invitation.
pitch = 'Samurai duels for two to four players, right in the browser. Open the link and fight. No download, no account.'
icon = 'data:image/png;base64,' + b64encode((src / 'icon.png').read_bytes()).decode()
replace('<meta name="theme-color" content="#0b151e">', f'''<meta name="description" content="{pitch}">
<meta property="og:type" content="website">
<meta property="og:title" content="Dusk Duel">
<meta property="og:description" content="{pitch}">
<meta property="og:image" content="https://raw.githubusercontent.com/talha252/dusk-duel/main/docs/invite.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A samurai in a straw hat faces an archer on a bridge at dusk">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b151e">
<meta name="application-name" content="Dusk Duel">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Dusk Duel">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<link rel="icon" type="image/png" sizes="192x192" href="{icon}">
<link rel="apple-touch-icon" href="{icon}">''')
replace('Dusk Duel · A two-player samurai game', 'Dusk Duel · Team Duel')
replace('>v0.2</small>', f'>{version}</small>')
replace('</svg>Fighters</button>', '''</svg>Fighters &amp; moves</button><i></i><button id="cards"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="m12 6 13-3 4 20-13 3zM12 6 3 10l7 18 7-2.5M20 9l2 3-1 3-3-2z"/></svg>Cards</button><i></i><button id="market"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 13 7 5h18l3 8M4 13a4 4 0 0 0 8 0 4 4 0 0 0 8 0 4 4 0 0 0 8 0M6 17v11h20V17M13 28v-7h6v7"/></svg>Market</button><i></i><button id="tellUs">Feedback</button>''')
replace('</svg>How to play</button>', '</svg>Tutorial</button>')
replace('<div id="touch">','<div id="breaker" hidden><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 4 4 7v9l2 5 6 6-1-8 5-4-4-2 5-9M21 5l7 2v9l-3 6-9 7 3-10-3-2 6-5-3-2z"/></svg><span>Breaker</span><b></b></div><div id="burst"></div><div id="chain" hidden><i></i><i></i><i></i><b></b></div><div id="specials" aria-label="Special abilities"></div><div id="touch">')
replace('id="joinbtn"><svg><use href="#join"/></svg>Join duel','id="browse"><svg><use href="#join"/></svg>Duel lobby')
replace('<kbd>J</kbd> Slash','<kbd>J</kbd> Strike')
replace('<button type="button" class="menuAction" id="practice"><svg><use href="#target"/></svg>Practice</button>', '''
<button type="button" class="menuAction" id="tour"><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12"/><ellipse cx="16" cy="16" rx="5" ry="12"/><path d="M4 16h24M7 8q9 5 18 0M7 24q9-5 18 0"/></svg>World Tour</button>
<button type="button" class="menuAction" id="survival"><svg viewBox="0 0 32 32"><path d="M16 3q8 6 12 6-1 14-12 20Q5 23 4 9q6 0 12-6zM16 10l4 7-4 5-4-5z"/></svg>Survival</button>
<button type="button" class="menuAction" id="practice"><svg><use href="#target"/></svg>Practice</button>''')
replace('<div id="status"></div>', '<div id="status"></div><div id="locationName"></div>')
replace('try{localStorage.setItem(lessonRecord,JSON.stringify([...completedDrills]))}catch{}','saveCareer()')
replace('<div id="tools">', '''<div id="tools">
<button id="profile" title="Account"><svg viewBox="0 0 32 32"><circle cx="16" cy="10" r="6"/><path d="M5 29q0-11 11-11t11 11"/></svg><span id="accountLabel">Sign in</span></button>
<button id="landscape" class="square" title="Landscape mode" aria-label="Landscape mode"><svg viewBox="0 0 32 32"><rect x="3" y="9" width="26" height="15" rx="3"/><path d="M24 13v7M9 3 5 6l4 3M5 6h15"/></svg></button>''')
replace('<div id="leaves"', '''<button id="career"><svg><use href="#flower"/></svg><span>Career <small id="careerSummary"></small></span></button><div id="leaves"''')
replace('<button type="button" class="menuAction" id="tour">', '''<button type="button" class="menuAction" id="team"><svg viewBox="0 0 32 32"><circle cx="12" cy="11" r="5"/><path d="M3 26q0-9 9-9t9 9M20 6a5 5 0 0 1 0 10q9 0 9 10"/></svg>Team Duel <small>2v2</small></button>
<button type="button" class="menuAction" id="tour">''')
replace('<div id="hud">', '''<div id="hud">
<div id="victoryStage" role="status" aria-atomic="true" hidden>
<div id="victoryTitle"></div><div id="victoryCast"></div></div>
<div id="faceoff" aria-hidden="true" hidden></div><div id="teamBoard" hidden></div><div id="teamLabels"></div>
<button id="swapTarget" hidden aria-label="Switch enemy target"><svg><use href="#target"/></svg><span>Target</span> <kbd>T</kbd></button>''')
# The title screen offers three things at first sight. The six modes keep their buttons and IDs inside two groups,
# and Career joins the small row at the bottom.
a, b = s.index('<div class="choices">'), s.index('</div>\n</div>\n<footer>')
modes = dict(re.findall(r'(<button type="button" class="menuAction[^"]*" id="(\w+)">.*?</button>)', s[a:b]))
modes = {name: button.replace(' primary', '') for button, name in modes.items()}
assert set(modes) == {'host', 'browse', 'team', 'tour', 'survival', 'practice'}, modes.keys()
group = lambda name, label, glyph, inside: (
    f'<button type="button" class="menuAction" id="{name}" aria-expanded="false" aria-controls="{name}Menu">'
    f'<svg viewBox="0 0 32 32">{glyph}</svg>{label}</button>\n<div class="subMenu" id="{name}Menu" hidden>\n'
    + '\n'.join(modes[k] for k in inside) + '\n</div>')
s = s[:a] + '<div class="choices">\n<button type="button" class="menuAction primary" id="play"><svg><use href="#swords"/></svg>Play</button>\n<button type="button" class="menuAction" id="ranked"><svg viewBox="0 0 32 32"><path d="m4 9 6 6 6-10 6 10 6-6-3 16H7zM7 28h18"/></svg>Ranked</button>\n' + group(
    'friends', 'With friends', '<circle cx="12" cy="11" r="5"/><path d="M3 26q0-9 9-9t9 9M20 6a5 5 0 0 1 0 10q9 0 9 10"/>',
    ('host', 'browse', 'team')) + '\n' + group(
    'alone', 'Solo', '<circle cx="16" cy="10" r="6"/><path d="M5 29q0-11 11-11t11 11"/>', ('practice', 'tour', 'survival')) + '\n' + s[b:]
career = '<button id="career"><svg><use href="#flower"/></svg><span>Career <small id="careerSummary"></small></span></button>'
replace(career, '')
replace('<nav><button id="how">', '<nav>' + career + '<i></i><button id="how">')
replace('<div id="leaves"', '<div id="embers" aria-hidden="true"></div><div id="leaves"')
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(s)
