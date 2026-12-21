-- Aggregates the web dashboard loads: dataset (data/) → web/public/data/.
-- Run from the repository root: npm run aggregates.
--
-- They hold counts and sums, never ratios: a page computes its measures
-- (approval rate, average ticket…) from them, so any filter combination adds
-- up correctly. Which measures and pages exist is defined in roadmap EP-06;
-- this file grows with them. Every file must stay small (ADR-002): the total
-- is checked by analytics/aggregates.test.ts.

CREATE VIEW transactions AS
SELECT * FROM 'data/fact_transactions.parquet';

-- Transactions by month and by every dimension the first pages are likely to
-- filter on. One row per combination that occurs.
COPY (
  SELECT
    strftime(date, '%Y-%m') AS month,
    wallet_id,
    transaction_type,
    response_code = '00' AS approved,
    decline_reason,
    is_fraud,
    disputed,
    count(*)::INTEGER AS transactions,
    sum(amount)::DECIMAL(18, 2) AS amount
  FROM transactions
  GROUP BY ALL
  ORDER BY ALL
) TO 'web/public/data/transactions_monthly.parquet'
  (FORMAT parquet, COMPRESSION snappy);
