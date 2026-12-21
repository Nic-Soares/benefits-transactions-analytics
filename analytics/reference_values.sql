-- Reference values: control numbers computed from the full dataset, which
-- both front ends must show (docs/runbooks/releases.md, parity checklist).
-- Run from the repository root: npm run aggregates.
--
-- The output (analytics/reference_values/*.json) is committed: a dataset
-- upgrade shows up as a diff to review, and CI fails if the files differ from
-- what the pinned dataset gives. The web's aggregates are tested against
-- them (analytics/aggregates.test.ts); Power BI is checked by hand at each
-- release.
--
-- Like the aggregates, they are counts and sums, not measures.

CREATE VIEW transactions AS
SELECT * FROM 'data/fact_transactions.parquet';

-- Volume and value by month, transaction type and outcome
COPY (
  SELECT
    strftime(date, '%Y-%m') AS month,
    transaction_type,
    response_code = '00' AS approved,
    count(*) AS transactions,
    sum(amount) AS amount
  FROM transactions
  GROUP BY ALL
  ORDER BY ALL
) TO 'analytics/reference_values/transactions_by_month.json'
  (FORMAT json, ARRAY true);

-- Declines by reason, over the whole window
COPY (
  SELECT
    decline_reason,
    count(*) AS transactions,
    sum(amount) AS amount
  FROM transactions
  WHERE response_code <> '00'
  GROUP BY ALL
  ORDER BY ALL
) TO 'analytics/reference_values/declines_by_reason.json'
  (FORMAT json, ARRAY true);

-- Fraud and disputes by outcome, over the whole window
COPY (
  SELECT
    is_fraud,
    disputed,
    response_code = '00' AS approved,
    count(*) AS transactions,
    sum(amount) AS amount
  FROM transactions
  GROUP BY ALL
  ORDER BY ALL
) TO 'analytics/reference_values/fraud.json'
  (FORMAT json, ARRAY true);
