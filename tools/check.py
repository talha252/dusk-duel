"""Verify the repository from any working directory. Never contact a live room."""
import argparse
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def run(*args):
    print("+", *map(str, args), flush=True)
    subprocess.run(args, cwd=ROOT, check=True)


def check_docs():
    headings = {}
    checked = 0
    for doc in [*ROOT.glob("*.md"), *(ROOT / "docs").glob("*.md"), *(ROOT / ".github").glob("*.md")]:
        for link in re.findall(r'\]\(([^)]+)\)', doc.read_text(encoding="utf-8")):
            relative, _, anchor = link.partition("#")
            if "://" in relative or relative.startswith("mailto:"):
                continue
            target = (doc.parent / relative).resolve() if relative else doc
            if ROOT not in target.parents or not target.exists():
                raise SystemExit(f"Broken link in {doc.name}: {link}")
            if anchor and target.suffix == ".md":
                if target not in headings:
                    titles = re.findall(r"^#{1,6} +(.+)$", target.read_text(encoding="utf-8"), re.M)
                    headings[target] = {re.sub(r"[^\w -]", "", s.lower()).strip().replace(" ", "-")
                                        for s in titles}
                if anchor not in headings[target]:
                    raise SystemExit(f"Missing heading in {doc.name}: {link}")
            checked += 1
    print(f"Documentation paths and headings OK ({checked} links)", flush=True)


def check_builds():
    with tempfile.TemporaryDirectory() as tmp:
        for release in ("v04", "v05", "v06", "v07", "v08"):
            dest = Path(tmp) / (release + ".html")
            packed = ROOT / "work" / release / "index.html"
            run(sys.executable, release + "/pack.py", "deploy/template.html", dest)
            if not packed.is_file() or dest.read_bytes() != packed.read_bytes():
                raise SystemExit(f"Stale client. Rebuild with python3 {release}/pack.py "
                                 f"deploy/template.html work/{release}/index.html")
            remarks = dest.read_bytes().split(b"<!-- LICENSES", 1)[-1]
            if (ROOT / "LICENSE").read_bytes().strip() not in remarks:
                raise SystemExit(f"Original code notice missing in {packed.name}")
            if release in ("v07", "v08") and (ROOT / "v07" / "MEDIAPIPE.txt").read_bytes().strip() not in remarks:
                raise SystemExit(f"MediaPipe notice missing in {release}")
        # Messengers give up after the first few kilobytes. A canonical address would drop the invitation.
        top = dest.read_bytes()[:4096].decode(errors="ignore")
        picture = re.search(r'og:image" content="https://[^"]+/main/(docs/[^"]+)"', top)
        if not picture or not (ROOT / picture[1]).is_file() or "og:url" in top or "canonical" in top:
            raise SystemExit("Link previews need their tags at the top of the page, a picture in docs and no og:url")
    print("All five clients match their source and include the required notices", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--full", action="store_true",
                        help="also run multiplayer and account tests with local test dependencies")
    args = parser.parse_args()
    if not shutil.which("node"):
        parser.error("Install Node.js and make node available on PATH")
    check_docs()
    check_builds()
    for suite in ("engine", "combos", "timing", "combat", "poses"):
        run("node", f"test/{suite}05.cjs")
    run("node", "test/victory083.cjs")
    run("node", "test/modes06.cjs")
    run("node", "test/drills07.cjs")
    run("node", "test/teamcombat08.cjs")
    run("node", "test/saves083.cjs")
    run("node", "test/delay084.cjs")
    run("node", "test/cards087.cjs")
    run("node", "test/training08.cjs")
    run("node", "test/lab091.cjs")
    run("node", "test/same093.cjs")
    if args.full:
        for suite in ("picks082", "hud082", "latency082", "progress08"):
            run("node", f"test/{suite}.cjs")
        run(sys.executable, "test/directory084.py")
        run(sys.executable, "test/reconnect082.py")
        run(sys.executable, "test/profile08.py")
        run(sys.executable, "test/usage086.py")
        run(sys.executable, "test/teamnet08.py")
        run("node", "test/tutorial07.cjs")
        run(sys.executable, "test/relay05.py")
        run(sys.executable, "test/check05.py", "--all")
    print("All selected checks passed.")


if __name__ == "__main__":
    main()
