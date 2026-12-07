# Implementation Review Notes

## What the repository demonstrates

The original Clay/Claygent case study captured enrichment, signal lookup, AI research, scoring, review routing and CSV delivery. The original PASS matrix and screenshots are historical evidence. This repository does not include deployable Clay table formulas, the full original prompt or live credentials; no live Clay configuration was changed during this review.

## Export verification (2026-12-07 UTC)

The preserved actionable export contains four real-domain records, all historically marked P1 and Auto-Approved. Offline parsing found consistent record widths, valid research JSON and correct recorded component sums and numerical tiers. That does not validate the underlying claims or current buying intent.

A conservative independent reference audit found:

| Account | Review reasons |
| --- | --- |
| Hightouch | Missing direct source URL in AI signal evidence; uncertainty; historical timing score no longer current |
| Attio | Missing direct source URL in AI signal evidence; uncertainty; historical timing score no longer current |
| Apollo | Uncertainty; historical timing score no longer current |
| Usercentrics | Missing matched signal date; missing direct source URL in AI signal evidence; uncertainty |

All four should be reviewed before present-day operational use. Missing a direct URL in the AI field does not mean no source exists elsewhere. The report does not retrospectively invalidate the original dated scoring.

## Independent audit

Run with Node.js 22+ (no package dependencies):

    node scripts/audit-export.js --self-test
    node scripts/audit-export.js evidence/exports/actionable-accounts.csv --as-of 2026-12-07T00:00:00Z

The reference audit checks the observed JSON contract, domain identity, duplicates, score arithmetic and numeric tiers, signal recency, confidence, uncertainty and presence of a direct source URL. It never writes to the original CSV or Clay. A nonzero exit indicates structural/integrity errors; Manual Review is a normal report outcome. A record eligible for human release still needs source verification and a human decision.

## Remaining work

- Add per-claim source URLs, dates and explicit fact/hypothesis labels to a future Claygent schema; do not invent missing sources.
- Implement and test equivalent review rules in the actual Clay table. The reference audit is intentionally stricter than the historical approval logic.
- Preserve observed event date, evidence retrieval timestamp and scoring timestamp separately.
- Verify evidence source availability, account fit and current signals before outreach; this offline audit performs no web research.
- Export or document the exact Clay formulas and prompt for reproducibility. The historical export is not a live lead list.
