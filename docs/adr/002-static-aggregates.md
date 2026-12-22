# ADR-002 — Static Parquet aggregates read in the browser

## Status
Accepted (2026-11-03; roadmap `EP-01`).

## Context
The dataset has about 5.7 million transactions, far too much to send to a
browser. A backend with a query API would answer any question, but it costs
money to run, has to be secured and monitored, and turns a portfolio project
into a service. The dashboard's questions are known ahead of time: its pages
group and filter by a small set of dimensions.

## Decision
- No backend. DuckDB (CLI and SQL in `analytics/`) builds small aggregates
  from the pinned dataset ahead of time, as Parquet with Snappy compression.
- The browser loads them with [hyparquet](https://github.com/hyparam/hyparquet)
  and filters them in TypeScript.
- The aggregates are not versioned. CI builds them from the dataset release
  pinned in `dataset.version`; locally, `npm run aggregates` does the same.
- Their total size stays at a few megabytes. When a page needs more detail
  than that allows, the aggregate changes, not the architecture.
- Reference values (`analytics/reference_values.sql`) are computed from the
  full dataset; a test checks the web's numbers against them.

## Consequences
- The web dashboard is static files: hosting is cheap and needs no upkeep
  (ADR-005).
- Every filter combination a page offers must be answerable from the
  aggregates. Adding a dimension means changing the SQL and rebuilding.
- Power BI reads the full dataset, not the aggregates. The reference values
  are what keeps the two in agreement.
- One exception (2026-12-21): how long each month's credit lasts needs, for
  every wallet-month, the day its spending crossed a threshold. That is heavy
  and hard to check in DAX, so Power BI imports the same
  `credit_survival.parquet` the web reads, and both draw the same curve by
  construction. Building the report therefore needs `npm run aggregates` too.
