## What changes for players or contributors?

Write the lines for the changelog here. The version and the changelog change only in the release commit.

## How to reproduce or review

Include the fighter lineup, player slots, upgrade rules, input sequence and starting distance for combat changes. Remove account details and private match links from screenshots.

## Verification

- [ ] Ran `python3 tools/check.py` and committed any required rebuilt client.
- [ ] For input or network changes, ran the full suite including duel and team cases or explained the gap.
- [ ] For a change that should leave fights alone, `node tools/same.cjs --base main` reported the same, and `node tools/looks.cjs --base main` for drawing code. Otherwise the change is intended.
- [ ] For visual changes, inspected the game in a browser and described what changed.
