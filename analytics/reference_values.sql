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

-- The rest are computed from the dataset directly, never from the aggregates,
-- so the tests compare two independent paths to the same number.

-- Where: approved volume by the establishment's state
COPY (
  SELECT e.state, count(*) AS transactions, sum(t.amount) AS amount
  FROM transactions t
  JOIN 'data/dim_establishments.parquet' e ON e.id = t.establishment_id
  WHERE t.response_code = '00' AND t.transaction_type <> 'reversal'
  GROUP BY ALL
  ORDER BY ALL
) TO 'analytics/reference_values/by_state.json' (FORMAT json, ARRAY true);

-- Where: the median approved purchase by establishment category, interpolated
-- from log-spaced bins, ten per decade, as both front ends compute it
-- (docs/report-spec.md). Within 0.6% of the exact median in v1.0.0
COPY (
  WITH purchases AS (
    SELECT e.category, floor(log10(t.amount) * 10) AS bin
    FROM transactions t
    JOIN 'data/dim_establishments.parquet' e ON e.id = t.establishment_id
    WHERE t.response_code = '00' AND t.transaction_type = 'purchase'
  ),
  bins AS (
    SELECT category, bin, count(*) AS n FROM purchases GROUP BY ALL
  ),
  running AS (
    SELECT
      *,
      sum(n) OVER (PARTITION BY category ORDER BY bin) AS through,
      sum(n) OVER (PARTITION BY category) AS total
    FROM bins
  ),
  median_bin AS (
    SELECT * FROM running
    WHERE through >= total / 2.0
    QUALIFY row_number() OVER (PARTITION BY category ORDER BY bin) = 1
  )
  SELECT
    category,
    round(
      pow(10, bin / 10) * pow(pow(10, 0.1), (total / 2.0 - (through - n)) / n),
      2
    ) AS median_amount
  FROM median_bin
  ORDER BY ALL
) TO 'analytics/reference_values/median_ticket.json' (FORMAT json, ARRAY true);

-- When: attempts by weekday (0 = Sunday) and hour
COPY (
  SELECT dayofweek(date) AS weekday, hour(date) AS hour, count(*) AS attempts
  FROM transactions
  WHERE transaction_type <> 'reversal'
  GROUP BY ALL
  ORDER BY ALL
) TO 'analytics/reference_values/by_hour.json' (FORMAT json, ARRAY true);

-- Fraud: fraudulent attempts by day
COPY (
  SELECT date::DATE AS day, count(*) AS fraud_attempts
  FROM transactions
  WHERE is_fraud
  GROUP BY ALL
  ORDER BY ALL
) TO 'analytics/reference_values/fraud_by_day.json' (FORMAT json, ARRAY true);

-- Credit: credited and net spending by month and wallet, from the balance
-- movements
COPY (
  SELECT
    strftime(operation_date, '%Y-%m') AS month,
    wallet_id,
    sum(operation_amount) FILTER (WHERE operation_type = 'credit') AS credited,
    sum(CASE
      WHEN operation_type IN ('purchase', 'withdrawal') THEN operation_amount
      WHEN operation_type = 'reversal' THEN -operation_amount
      ELSE 0
    END) AS spent
  FROM 'data/fact_balance_movements.parquet'
  GROUP BY ALL
  ORDER BY ALL
) TO 'analytics/reference_values/credit_by_month.json' (FORMAT json, ARRAY true);
