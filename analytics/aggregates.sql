-- Aggregates the web dashboard loads: dataset (data/) → web/public/data/.
-- Run from the repository root: npm run aggregates.
--
-- One file per need of the pages in docs/report-spec.md. Each holds counts
-- and sums, never ratios, by the dimensions of the global filters (month,
-- wallet, network, employer segment), so a page computes its measures for any
-- filter combination and the result adds up. Medians come from amount bins,
-- regression from its sums of squares, survival curves from event counts.
-- The total size stays small (ADR-002), checked by analytics/aggregates.test.ts.

-- Every attempt and reversal, with the dimensions the pages filter on
CREATE VIEW tx AS
SELECT
  t.*,
  strftime(t.date, '%Y-%m') AS month,
  c.segment,
  e.category,
  e.state,
  t.response_code = '00' AS approved,
  f.decline_family
FROM 'data/fact_transactions.parquet' t
JOIN 'data/dim_companies.parquet' c ON c.id = t.company_id
JOIN 'data/dim_establishments.parquet' e ON e.id = t.establishment_id
-- Who caused a decline: one mapping for both front ends (docs/report-spec.md)
LEFT JOIN 'analytics/decline_families.csv' f USING (decline_reason);

-- Overview, Declines, Network, Fraud: counts and amounts by every dimension
-- those pages split on
COPY (
  SELECT
    month, wallet_id, modality_id, segment,
    transaction_type, approved, decline_reason, decline_family, capture_type,
    is_fraud, fraud_scenario, disputed,
    count(*)::INTEGER AS transactions,
    sum(amount)::DECIMAL(18, 2) AS amount
  FROM tx
  GROUP BY ALL
  ORDER BY ALL
) TO 'web/public/data/transactions.parquet' (FORMAT parquet, COMPRESSION snappy);

-- Where: approved purchases by establishment category in log-spaced amount
-- bins (ten per decade; bin b holds amounts in [10^(b/10), 10^((b+1)/10))),
-- for the median, quartiles and histogram, and TPV by category and wallet
COPY (
  SELECT
    month, wallet_id, modality_id, segment, category,
    floor(log10(amount) * 10)::SMALLINT AS amount_bin,
    count(*)::INTEGER AS transactions,
    sum(amount)::DECIMAL(18, 2) AS amount
  FROM tx
  WHERE approved AND transaction_type = 'purchase'
  GROUP BY ALL
  ORDER BY ALL
) TO 'web/public/data/ticket_bins.parquet' (FORMAT parquet, COMPRESSION snappy);

-- Where: approved volume by the establishment's state
COPY (
  SELECT
    month, wallet_id, modality_id, segment, state,
    count(*)::INTEGER AS transactions,
    sum(amount)::DECIMAL(18, 2) AS amount
  FROM tx
  WHERE approved AND transaction_type <> 'reversal'
  GROUP BY ALL
  ORDER BY ALL
) TO 'web/public/data/by_state.parquet' (FORMAT parquet, COMPRESSION snappy);

-- Where: approved volume per establishment and wallet, over the whole window,
-- for the concentration curve. Too large with every filter, so only the
-- wallet filter applies to it (docs/report-spec.md); establishments are ids,
-- never names
COPY (
  SELECT
    wallet_id, establishment_id,
    sum(amount)::DECIMAL(18, 2) AS amount
  FROM tx
  WHERE approved AND transaction_type <> 'reversal'
  GROUP BY ALL
  ORDER BY ALL
) TO 'web/public/data/by_establishment.parquet' (FORMAT parquet, COMPRESSION snappy);

-- When: attempts by weekday (0 = Sunday) and hour
COPY (
  SELECT
    month, wallet_id, modality_id, segment,
    dayofweek(date)::TINYINT AS weekday,
    hour(date)::TINYINT AS hour,
    count(*)::INTEGER AS attempts
  FROM tx
  WHERE transaction_type <> 'reversal'
  GROUP BY ALL
  ORDER BY ALL
) TO 'web/public/data/by_hour.parquet' (FORMAT parquet, COMPRESSION snappy);

-- When, Credit, Fraud: one row per day. Attempts and balance-driven declines
-- (by day of the month), approved volume (calendar), fraud by day and
-- scenario (Poisson baseline, drill-through)
COPY (
  SELECT
    date::DATE AS day, wallet_id, modality_id, segment,
    fraud_scenario,
    (count(*) FILTER (WHERE transaction_type <> 'reversal'))::INTEGER AS attempts,
    (count(*) FILTER (WHERE decline_reason = 'insufficient_balance'))::INTEGER
      AS balance_declines,
    (count(*) FILTER (WHERE approved AND transaction_type <> 'reversal'))::INTEGER
      AS approved,
    coalesce(sum(amount) FILTER (WHERE approved AND transaction_type <> 'reversal'), 0)::DECIMAL(18, 2)
      AS amount,
    (count(*) FILTER (WHERE is_fraud))::INTEGER AS fraud_attempts
  FROM tx
  GROUP BY ALL
  ORDER BY ALL
) TO 'web/public/data/daily.parquet' (FORMAT parquet, COMPRESSION snappy);

-- Credit: each card wallet's month, from the balance movements. Spending is
-- net (purchases and withdrawals, minus reversals); the network and segment
-- come from the card and the employer
CREATE VIEW wallet_month AS
WITH movements AS (
  SELECT
    m.card_wallet_id, m.wallet_id,
    strftime(m.operation_date, '%Y-%m') AS month,
    day(m.operation_date) AS day,
    m.operation_type, m.operation_amount,
    cd.modality_id, co.segment
  FROM 'data/fact_balance_movements.parquet' m
  JOIN 'data/dim_cards.parquet' cd ON cd.id = m.card_id
  JOIN 'data/dim_cardholders.parquet' ch ON ch.id = cd.cardholder_id
  JOIN 'data/dim_companies.parquet' co ON co.id = ch.company_id
),
daily AS (
  SELECT
    card_wallet_id, wallet_id, month, modality_id, segment, day,
    sum(operation_amount) FILTER (WHERE operation_type = 'credit') AS credited,
    coalesce(sum(CASE
      WHEN operation_type IN ('purchase', 'withdrawal') THEN operation_amount
      WHEN operation_type = 'reversal' THEN -operation_amount
    END), 0) AS spent
  FROM movements
  GROUP BY ALL
),
running AS (
  SELECT
    *,
    sum(credited) OVER w_month AS month_credit,
    sum(spent) OVER (w_month ORDER BY day) AS spent_so_far
  FROM daily
  WINDOW w_month AS (PARTITION BY card_wallet_id, month)
)
SELECT
  card_wallet_id, wallet_id, month, modality_id, segment,
  any_value(month_credit) AS credited,
  sum(spent) AS spent,
  -- The first day spending reached half, and 90%, of the month's credit;
  -- null when it never did (censored at the month's end)
  min(day) FILTER (WHERE spent_so_far >= 0.5 * month_credit) AS day_half,
  min(day) FILTER (WHERE spent_so_far >= 0.9 * month_credit) AS day_90
FROM running
GROUP BY ALL
HAVING any_value(month_credit) > 0;

-- Credit: credited and spent, with the sums a regression of spending on
-- credit needs (slope and r from n, Σx, Σy, Σx², Σy², Σxy)
COPY (
  SELECT
    month, wallet_id, modality_id, segment,
    count(*)::INTEGER AS wallet_months,
    sum(credited)::DECIMAL(18, 2) AS credited,
    sum(spent)::DECIMAL(18, 2) AS spent,
    sum(credited * credited)::DOUBLE AS sum_credited_sq,
    sum(spent * spent)::DOUBLE AS sum_spent_sq,
    sum(credited * spent)::DOUBLE AS sum_credited_spent
  FROM wallet_month
  GROUP BY ALL
  ORDER BY ALL
) TO 'web/public/data/credit.parquet' (FORMAT parquet, COMPRESSION snappy);

-- Credit: the scatter of spending on credit, binned (R$ 50 squares up to
-- R$ 2,000; larger values in the last bin) so it draws as a density
COPY (
  SELECT
    month, wallet_id, modality_id, segment,
    least(floor(credited / 50), 40)::TINYINT AS credited_bin,
    least(greatest(floor(spent / 50), 0), 40)::TINYINT AS spent_bin,
    count(*)::INTEGER AS wallet_months
  FROM wallet_month
  GROUP BY ALL
  ORDER BY ALL
) TO 'web/public/data/credit_scatter.parquet' (FORMAT parquet, COMPRESSION snappy);

-- Credit: survival of the month's credit. Wallet-months by the day half, and
-- 90%, of the credit was spent; day 0 = never (censored at month end). As
-- every censoring falls at the month's end, the share still above a threshold
-- on day d is 1 − (events up to d) ÷ (all wallet-months), the Kaplan–Meier
-- estimate
COPY (
  SELECT month, wallet_id, modality_id, segment,
    'half' AS threshold, coalesce(day_half, 0)::TINYINT AS day,
    count(*)::INTEGER AS wallet_months
  FROM wallet_month GROUP BY ALL
  UNION ALL
  SELECT month, wallet_id, modality_id, segment,
    '90' AS threshold, coalesce(day_90, 0)::TINYINT AS day,
    count(*)::INTEGER AS wallet_months
  FROM wallet_month GROUP BY ALL
  ORDER BY ALL
) TO 'web/public/data/credit_survival.parquet' (FORMAT parquet, COMPRESSION snappy);
