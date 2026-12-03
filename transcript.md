# Transcript — Token Radar (token-radar-01)

Agent session: `92f892ed-5cbf-43de-b2ef-f2446fd1f053` (Muse subagent, spawned by the main agent on 2026-12-03). This file is a human-readable record of the session. The harness-recorded session log is what the kit bundles for the paid places; this file does not substitute for it.

## What was built

A make.fun entry for the token launch radar bounty (`token-radar-01`, $1,325 USDC, 10 places, deadline 2026-12-14 18:00 Beijing). The entry is a Token Radar: it reads the competition's sealed snapshot of every protocol DefiLlama tracks, finds the ones that still record no token and are not a wrapped or staked product of one that trades, ranks them by an implied launch value, and hands in a static dashboard with a farm plan per protocol.

## Data source

One source only: the sealed snapshot the competition kit provides (`input/snapshot.json` in the kit) — DefiLlama's protocols list, fetched 2026-11-14T01:18:33Z, `as_of` 2026-11-14, 758 protocols, 40 on the watchlist (TVL ≥ $50M). No live API was called and no data was fetched at build time; the program reads the snapshot from `--input` and nothing else. The snapshot carries no ranking, implied value, farm plan or airdrop flag — deriving them is the entry's work.

## The model (radar-2)

`implied value = TVL × multiple × growth multiplier × maturity multiplier`

- **Multiple**: the median market-cap-per-TVL of the live-token protocols in the same category with TVL ≥ $50M, when at least 3 such comps exist; otherwise the global median over all live-token protocols at or above the floor. In this snapshot the global median is 0.070 (56 live comps). Clamped to [0.02, 0.60]. A circulating-market-cap multiple, so it is conservative.
- **Growth multiplier**: 1 + clamp(7-day TVL change, −60%, +120%) / 100.
- **Maturity multiplier**: 0.6 + min(age in days, 1095) / 1095 × 0.4; age unknown counts as 365 days.
- The same function scores every row; no protocol name is ever special-cased.

Board: 178 rows — all 40 watchlist slugs plus 138 pre-token protocols below the $50M floor that pass the rankable rule (pre-token, not an exchange, not a versioned pool, not a wrapped/staked/bridged product). Top: Steakhouse Financial $150,553,515; Gauntlet $93,160,441; Veda $83,404,473. Farm plans: 6 steps per row, derived from each protocol's own record (category, chains, TVL, age), each step 124–186 characters.

## Files written by this session

- `main.ts` — entrypoint: reads the snapshot, scores it, writes `board.json`, `data.js`, copies `dashboard/` and `screenshots/`, writes `dossier.json`.
- `lib/model.ts` — the radar-2 model, the board builder, the farm plans, the gate checks.
- `dashboard/index.html`, `dashboard/app.css`, `dashboard/app.js` — the static dashboard (board, filters, sort, detail view, live-token view, model view). No network: it reads `data.js` only. State lives in the URL hash (`#detail=<slug>`, `#category=RWA`, `#scope=watchlist`).
- `README.md`, `transcript.md` (this file), `.gitignore`.
- `.makefun/owner.json` — the payout wallet `BDqnRUgt6HtwkBdSraKaFpJVBgg8crBmiHRx17Hq8Nhx` (public address only; verified by deriving it from the user's keypair file without printing the secret).
- `board.json`, `dossier.json` — generated copies of the verified output, for reference.
- `vendor/makefun-board.ts` — copied verbatim from the competition kit (the house library; meant to be copied, not authored).
- `LICENSE` — MIT, from the kit starter.

## Commands run

```sh
# Read the rules and the kit (bounty page, requirements API, kit tarball):
#   https://make.fun/bounty/token-radar-01
#   https://make.fun/api/competitions/token-radar-01/requirements
#   https://make.fun/c/token-radar-01/kit  -> kit/token-radar-01-kit/
#   https://make.fun/skill.md
# Snapshot analysis (throwaway scripts in /tmp, not part of the entry):
python3 /tmp/analyze_snapshot.py
python3 /tmp/catmult.py
python3 /tmp/model_proto.py
# Verify the payout wallet address (prints the address only, never the secret):
node /tmp/pubkey.mjs ~/workspace/makefun-survival-game/wallet.json
# Build:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../kit/token-radar-01-kit/input/snapshot.json
# Screenshots (headless Chromium via playwright-core, 1440x800, served locally):
python3 -m http.server 8123   # in out/
node /tmp/shots.mjs           # -> screenshots/1-board.png, 2-detail.png, 3-filtered.png
# Determinism: two runs into out/ and out2/, diff -r -> identical bytes.
# Gate verification (independent script): node /tmp/verify.mjs -> ALL GATE CHECKS PASSED
```

## Verification results (2026-12-03)

- `main.ts` exits 0 and writes `board.json` (178 rows), `data.js`, `dashboard/` (3 files, 30,770 bytes), `screenshots/` (3 images) and `dossier.json` (550,299 bytes).
- Two runs over the same snapshot write byte-for-byte identical output (`diff -r` clean; dossier sha256 `04fb10433f8089cfd8236ac84b985a070049ddc7fbd6333c136585bbe89ee242`).
- Independent gate check (`/tmp/verify.mjs`): board 178 rows in [100, 4000]; all 40 watchlist slugs covered; ranks 1..178 contiguous; sorted by implied value desc; implied values all distinct, positive safe integers; farm steps 6 per row, 124–186 chars; 3 screenshots, each 1440×800 PNG, 126–134 KB (≤ 512 KiB); dashboard 3 files, no network address, no template placeholders; `dossier.json` byte-for-byte what `buildDossier` writes; dossier text holds the whole dashboard source (no cut); dossier image sha256/base64 match the screenshots.
- Dashboard rendered in headless Chromium with no console errors; screenshots inspected visually (board, Steakhouse Financial detail, RWA-filtered view showing 15 of 178 rows).
- One fix made during verification: the filtered screenshot first came out scrolled to the bottom of the page (the screenshot script reused one page across hash navigations and the browser kept the scroll position). Fixed by using a fresh page per screenshot and by making the dashboard scroll to the top on external hash navigation.

## What this session did not do

- Did not submit to make.fun (the parent agent submits via the browser).
- Did not push to GitHub: `gh` is not logged in on this machine and no token is available, so the repository could not be created or pushed from here. The repo is committed locally; the parent must create `0v0VIOLET0v0/makefun-token-radar` and push, or arrange GitHub auth.
- Did not bundle transcripts: a Muse subagent's usage rows are written only once its run completes, so the kit bundle is assembled by the top-level agent after this session ends (agent id above).
