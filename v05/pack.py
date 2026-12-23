from pathlib import Path
import sys
base = Path(__file__).resolve().parent
src, out = map(Path,sys.argv[1:])
s = src.read_text()
a,b = s.index('// World units are metres.'),s.index('</script>\n<!-- LICENSES')
s = s[:a] + '\n;\n'.join((base / (name+'.js')).read_text() for name in 'engine online arena people fighters software world showcase main'.split())+'\n'+s[b:]
def replace(old,new):
    global s
    assert s.count(old)==1,old
    s=s.replace(old,new)
replace('</style></head>',(base/'extras.css').read_text()+'\n</style></head>')
replace('\n-->\n</body>','\n\n'+(base/'MEDIAPIPE.txt').read_text()+'\n-->\n</body>')
replace('>v0.2</small>','>v0.5</small>')
replace('</svg>Fighters</button>','</svg>Fighters &amp; moves</button>')
replace('<div id="touch">','<div id="breaker" hidden><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 4 4 7v9l2 5 6 6-1-8 5-4-4-2 5-9M21 5l7 2v9l-3 6-9 7 3-10-3-2 6-5-3-2z"/></svg><span>Breaker</span><b></b></div><div id="burst"></div><div id="chain" hidden><i></i><i></i><i></i><b></b></div><div id="specials" aria-label="Special abilities"></div><div id="touch">')
replace('<kbd>J</kbd> Slash','<kbd>J</kbd> Strike')
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(s)
