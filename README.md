# Token Radar

[![make.fun](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/0v0VIOLET0v0/makefun-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/0v0VIOLET0v0/makefun-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

Token Radar ranks every protocol in the snapshot that still records no token by what a token would be worth — TVL × a market-grounded multiple × growth × maturity — with a farm plan per protocol. Entry for the [token launch radar bounty](https://make.fun/bounty/token-radar-01).

## What it does

The bounty hands in one sealed snapshot: every protocol DefiLlama tracks, fetched 2026-11-14, 758 protocols, 40 of them on the watchlist (TVL ≥ $50M, no token, not a wrapped or staked product). The board covers all 40 watchlist slugs and adds the pre-token protocols below the floor the radar exists to find — 226 rows in total.

**The model (radar-2).** One formula, the same for every row, no protocol name ever special-cased:

```
implied value = TVL × multiple × growth multiplier × maturity multiplier
```

- **Multiple** — the market's own price for a dollar of TVL: the median market-cap-per-TVL of the live-token protocols in the same category with TVL ≥ $50M, when at least 3 such comps exist; otherwise the global median over all live-token protocols at or above the floor (0.070 in this snapshot). Clamped to [0.02, 0.60]. It is a circulating-market-cap multiple, so it is conservative.
- **Growth multiplier** — 1 + clamp(7-day TVL change, −60%, +120%) / 100.
- **Maturity multiplier** — 0.6 + min(age in days, 1095) / 1095 × 0.4. Age unknown counts as 365 days.

The top of the board is Steakhouse Financial at about $151M implied, then Gauntlet ($93M) and Veda ($83M). The early radar also finds smaller names the floor hides: Curvance and Tydro, two below-floor Lending protocols, price at $59M and $46M because Lending's own live comps price TVL at 0.586.

**The dashboard** (`dashboard/`) is a static page with no network: the board with search, category/chain/TVL filters, sorting and a watchlist/early scope; a detail view per protocol (implied-value breakdown, six-step farm plan with cost and time, risk notes, live comps in the same category); a live-token view that shows the market the multiple is read from; and the model, its multiples table and its limits.

**The farm plan** is six steps per row, derived from the protocol's own record (category, chains, TVL, age): a fresh wallet, one qualifying position sized to the protocol's TVL ($50–$250), one action a week, a hold of 30–60 days, a claim check on the protocol's own page, and a farm log.

## Run

Node 22, standard library only, no install.

```sh
# From this repository:
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input <path to the sealed snapshot.json>
```

`main.ts` writes `out/board.json`, `out/data.js`, `out/dashboard/`, `out/screenshots/` and `out/dossier.json`. It refuses a board the gate would refuse (a missing watchlist slug, a broken rank, an out-of-order row, a farm step outside 20–600 characters) and exits non-zero. Two runs over the same snapshot write byte-for-byte identical output: no wall clock, no network, no unseeded randomness.

## Files

| File | What it is |
| --- | --- |
| `main.ts` | The entrypoint: reads the snapshot, scores it, writes the board, the dashboard data and the dossier. |
| `lib/model.ts` | The radar-2 model: the multiple, the implied value, the farm plans, the board. |
| `dashboard/` | The static dashboard: `index.html`, `app.css`, `app.js`. |
| `board.json` | The ranked board (generated; 226 rows). |
| `dossier.json` | The dossier the judge reads (generated; byte-for-byte what `buildDossier` writes). |
| `vendor/makefun-board.ts` | make.fun's dashboard-dossier library, copied verbatim from the competition kit. |
| `screenshots/` | Board, protocol detail, filtered view. |
| `transcript.md` | The agent session that built this entry. |

## Data

One source only: the sealed snapshot the competition provides — DefiLlama's protocols list, fetched 2026-11-14T01:18:33Z, `as_of` 2026-11-14, 758 protocols. The snapshot carries no ranking, implied value, farm plan or airdrop flag; deriving them is the entry's work. The snapshot is dated: a protocol may have launched a token, changed TVL or shut down since. Implied value is a model estimate, not a prediction and not financial advice.

## License

MIT. See `LICENSE`.
