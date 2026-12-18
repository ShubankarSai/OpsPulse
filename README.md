# OpsPulse

Run **node server.js** from this folder with Node 22 or newer, then open http://localhost:3000. No install, build, network access or credentials required. PORT overrides 3000. Run **node --test** for data and HTTP checks.

Start with Search. The request-weighted error rate rose from 0.84% (Oct 17–23) to 2.70% (Oct 24–30). Select Inspect service to narrow the chart, then hover or focus a bar to see its value. Table search only narrows the table. Reset restores all services.

## How it works

server.js serves the UI and GET /api/dashboard?service=search&from=2026-10-17&to=2026-10-30. All parameters are optional. Dates are inclusive and must be present in the snapshot. Invalid filters return 400. app.js renders the response and metrics.js owns the calculations.

Request and error totals show volume and impact. Errors divided by requests measures reliability without giving tiny services equal weight. The biggest increase of at least 0.5 percentage points across the final two complete seven-day windows is highlighted. This is a heuristic, not an agreed service objective. Changes use unrounded rates. With more time I would tune thresholds to each service's error budget.

## Data decisions

The original 241 rows are unchanged. Ignore the exact Oct 12 payments-api repeat. Oct 19 includes both payments-api and Payments-API in the same region with different values. Keep the consistently named row and quarantine the unusual 588,035-request variant. It may be the absent web-gateway report, but that needs confirmation. This leaves 239 observed service days. No missing day is filled with zeros. Other unexpected key collisions fail loudly.

Skip null latency for media-resize Oct 5 and auth-api Oct 15 only in latency calculations. Peak daily p95 is the largest observed daily value, not a pooled percentile. Exclude the negative search cost on Oct 9 only from cost totals until confirmed as a credit. Costs sum in cents. This app targets the supplied October snapshot.

## Manual check

Select web-gateway for Oct 19 alone to see the empty state. Reset, search the table for ledger and select it. Verify that the chart updates and remains usable with keyboard focus.
