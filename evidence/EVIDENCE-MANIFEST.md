# P3 Evidence Manifest

## Core Clay Evidence

01-target-accounts-before-enrichment.png
Raw target-account dataset before enrichment.

02-company-enrichment-results.png
Real company enrichment results in Clay.

03-job-posting-signal-preview.png
GTM job-posting signal preview across target accounts.

clay/04-signal-account-lookup.png
Multi-row lookup linking job-posting events back to target accounts.

clay/05-signal-record-schema.png
Underlying Clay job-signal record structure including title, posting date, domain and URL.

clay/06-signal-context-integration.png
Account-level signal context produced from matched Clay job events.

clay/07-latest-signal-date.png
Latest matched signal date extracted for recency scoring.

clay/08-human-review-routing.png
Human-in-the-loop governance using confidence, uncertainty and review status.

clay/09-actionable-accounts-view.png
Final prioritized auto-approved GTM account delivery view.

clay/10-manual-review-queue.png
Dedicated queue for accounts requiring human validation.

## Export Evidence

exports/actionable-accounts.csv
Historical actionable-account dataset exported from Clay. Preserved unchanged as evidence; revalidate before operational use. See [independent export audit](../docs/review-notes.md).
