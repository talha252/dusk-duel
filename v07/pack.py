"""Pack the offline v0.7 client with the v0.6 arenas and v0.5 transport."""
from pathlib import Path
import sys
base = Path(__file__).resolve().parent
arenas = base.parent / 'v06'
src, out = map(Path, sys.argv[1:])
s = src.read_text()
modules = [
    base / 'engine.js', base.parent / 'v05' / 'online.js', base / 'modes.js',
    *(arenas / (name + '.js') for name in 'arena bosphorus winter frontier dragon sakura'.split()),
    base / 'people.js', base / 'fighters.js', arenas / 'software.js', base / 'world.js',
    base / 'showcase.js', base / 'menu.js', arenas / 'soundscape.js',
    base / 'handbook.js', base / 'drills.js', base / 'tutorial.js', base / 'main.js'
]
a, b = s.index('// World units are metres.'), s.index('</script>\n<!-- LICENSES')
s = s[:a] + '\n;\n'.join(p.read_text() for p in modules) + '\n' + s[b:]

def replace(old, new):
    global s
    assert s.count(old) == 1, old
    s = s.replace(old, new)

replace('</style></head>', ''.join((base / css).read_text() for css in
        ('extras.css', 'journey.css', 'tutorial.css')) + '</style></head>')
replace('\n-->\n</body>', '\n\n' + (base/'MEDIAPIPE.txt').read_text() + '\n-->\n</body>')
replace('Dusk Duel · A two-player samurai game', 'Dusk Duel · World Tour')
replace('>v0.2</small>', '>v0.7</small>')
replace('</svg>Fighters</button>', '</svg>Fighters &amp; moves</button>')
replace('</svg>How to play</button>', '</svg>Tutorial</button>')
replace('<div id="touch">','<div id="breaker" hidden><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 4 4 7v9l2 5 6 6-1-8 5-4-4-2 5-9M21 5l7 2v9l-3 6-9 7 3-10-3-2 6-5-3-2z"/></svg><span>Breaker</span><b></b></div><div id="burst"></div><div id="chain" hidden><i></i><i></i><i></i><b></b></div><div id="specials" aria-label="Special abilities"></div><div id="touch">')
replace('<kbd>J</kbd> Slash','<kbd>J</kbd> Strike')
replace('<button type="button" class="menuAction" id="practice"><svg><use href="#target"/></svg>Practice</button>', '''
<button type="button" class="menuAction" id="tour"><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12"/><ellipse cx="16" cy="16" rx="5" ry="12"/><path d="M4 16h24M7 8q9 5 18 0M7 24q9-5 18 0"/></svg>World Tour</button>
<button type="button" class="menuAction" id="survival"><svg viewBox="0 0 32 32"><path d="M16 3q8 6 12 6-1 14-12 20Q5 23 4 9q6 0 12-6zM16 10l4 7-4 5-4-5z"/></svg>Survival</button>
<button type="button" class="menuAction" id="practice"><svg><use href="#target"/></svg>Practice</button>''')
replace('<div id="status"></div>', '<div id="status"></div><div id="locationName"></div>')
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(s)
