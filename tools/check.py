"""Verify the repository from any working directory. Never contact a live room."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import importlib.util
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]


def run(*args):
    print("+", *map(str, args), flush=True)
    subprocess.run(args, cwd=ROOT, check=True)


def run_together(jobs, lanes=2):
    """Run independent tests side by side. Report every failing suite after both lanes finish."""
    failed = []

    def work(args):
        start = time.monotonic()
        done = subprocess.run(args, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        print("+", *map(str, args), f"({time.monotonic() - start:.0f} s)\n" + done.stdout.decode(errors="replace"),
              end="", flush=True)
        if done.returncode:
            failed.append(" ".join(map(str, args)))

    with ThreadPoolExecutor(lanes) as pool:
        # The last one takes about as long as all others together, so it starts first.
        list(pool.map(work, reversed(jobs)))
    if failed:
        raise SystemExit("Failed: " + ", ".join(failed))


def check_docs():
    headings = {}
    checked = named = 0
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
        # A file named in a guide has to exist, so that moving code cannot leave a stale path behind.
        for quoted in re.findall(r"`([^`\n]+)`", doc.read_text(encoding="utf-8")):
            for name in re.findall(r"(?:^|[\s(])((?:v0\d|src|dist|test|tools|deploy|docs|\.github)/[\w./-]+\.\w+)", quoted):
                if not (ROOT / name).exists():
                    raise SystemExit(f"{doc.name} names a file that does not exist: {name}")
                named += 1
    print(f"Documentation paths and headings OK ({checked} links, {named} named files)", flush=True)


def check_build():
    with tempfile.TemporaryDirectory() as tmp:
        dest, packed = Path(tmp) / "index.html", ROOT / "dist/index.html"
        run(sys.executable, "tools/pack.py", dest)
        # Git does not hold the page. The tests read it from dist.
        if not packed.is_file() or dest.read_bytes() != packed.read_bytes():
            packed.parent.mkdir(exist_ok=True)
            shutil.copyfile(dest, packed)
        remarks = dest.read_bytes().split(b"<!-- LICENSES", 1)[-1]
        for notice in ("LICENSE", "src/fighters/MEDIAPIPE.txt"):
            if (ROOT / notice).read_bytes().strip() not in remarks:
                raise SystemExit(f"The page lacks the notice in {notice}")
        # Messengers give up after the first few kilobytes. A canonical address would drop the invitation.
        top = dest.read_bytes()[:4096].decode(errors="ignore")
        picture = re.search(r'og:image" content="https://[^"]+/main/(docs/[^"]+)"', top)
        if not picture or not (ROOT / picture[1]).is_file() or "og:url" in top or "canonical" in top:
            raise SystemExit("Link previews need their tags at the top of the page, a picture in docs and no og:url")
    print("The page is built and includes the required notices", flush=True)


def check_lint():
    """Mistakes that no run is needed to find. Not part of --full: a server that only plays the game has no Ruff."""
    if not (ROOT / "test" / "node_modules" / "eslint").is_dir():
        raise SystemExit("ESLint is missing. Run npm ci --prefix test")
    if importlib.util.find_spec("ruff") is None:
        raise SystemExit(f"Ruff is missing. Run {Path(sys.executable).name} -m pip install ruff")
    run("node", "test/lint.cjs")
    run(sys.executable, "-m", "ruff", "check", "--no-cache")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--full", action="store_true",
                        help="also run multiplayer and account tests with local test dependencies")
    parser.add_argument("--lint", action="store_true",
                        help="also look for mistakes with ESLint and Ruff")
    args = parser.parse_args()
    if not shutil.which("node"):
        parser.error("Install Node.js and make node available on PATH")
    check_build()
    check_docs()
    if args.lint:
        check_lint()
    jobs = []

    def run(*args):
        jobs.append(args)

    for suite in ("engine", "combos", "timing", "combat", "poses"):
        run("node", f"test/{suite}05.cjs")
    run("node", "test/movement.cjs")
    run("node", "test/mobile200.cjs")
    run("node", "test/victory083.cjs")
    run("node", "test/modes06.cjs")
    run("node", "test/drills07.cjs")
    run("node", "test/teamcombat08.cjs")
    run("node", "test/saves083.cjs")
    run("node", "test/delay084.cjs")
    run("node", "test/referee170.cjs")
    run("node", "test/cards087.cjs")
    run("node", "test/training08.cjs")
    run("node", "test/lab091.cjs")
    run("node", "test/same093.cjs")
    run("node", "test/roster093.cjs")
    run("node", "test/snapshots180.cjs")
    run("node", "test/looks180.cjs")
    if args.full:
        for suite in ("picks082", "hud082", "latency082", "progress08", "cast094", "signup095", "intro105", "market103", "aim120"):
            run("node", f"test/{suite}.cjs")
        run(sys.executable, "test/guests100.py")
        for suite in ("competition", "authority190", "receipts", "ladder"):
            run(sys.executable, f"test/{suite}.py")
        run("node", "test/receipts.cjs")
        run(sys.executable, "test/directory084.py")
        run(sys.executable, "test/reconnect082.py")
        run(sys.executable, "test/profile08.py")
        run(sys.executable, "test/ranked130.py")
        run(sys.executable, "test/usage086.py")
        run(sys.executable, "test/matchlog160.py")
        run(sys.executable, "test/teamnet08.py")
        run("node", "test/tutorial07.cjs")
        run("node", "test/first096.cjs")
        run(sys.executable, "test/relay05.py")
        run(sys.executable, "test/check05.py", "--all")
        run(sys.executable, "test/check05.py", "--judged", "lobby084.cjs")
    run_together(jobs)
    print("All selected checks passed.")


if __name__ == "__main__":
    main()
