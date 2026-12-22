# Report specification

**Status:** agreed 2026-12-21 (roadmap `EP-06`); the Power BI model and the
aggregates are built from it. Both front ends implement it page by page (ADR-001): the
Power BI report in `EP-06`, the web dashboard in `EP-09`. The aggregates
(`EP-03`) and reference values follow from the measures here.

The dashboard is **analytical**, not operational: it explains volume,
approval, declines, spending, credit and fraud. Reconciliation, pending
items and settlement are out of scope (roadmap assumption 3). The dataset has
no fees or interchange, so revenue isn't analysed either.

Values quoted below are from dataset `v1.0.0`, for orientation only; the
reference values are what the front ends are checked against.

---

## 1. How every page is built

Each page answers one business question, in the order an analysis takes:

| Step | On the page |
|---|---|
| Business question | the page's title is the question, in one sentence |
| Data | which tables and which period; the global filters in effect |
| Variable types | decide each chart: categories → ranked bars, quantities → histogram or boxplot, time → line or bars by period, two quantities → scatter |
| Exploration | the charts below |
| Analysis | the statistical method the question calls for (section 4) |
| Assumptions | what the method needs, stated where it is used |
| Reading | one sentence in business language under the title: what the page shows for the current filters |
| Limits | what these data do not let anyone claim, with the method's assumptions, in the page's "About this page" dialog |

The reading changes with the filters, so it is written from the measures,
not as fixed text.

### One screen, no scrolling

Every page fits one 1280 × 720 screen on desktop, the size of a Power BI
page, so both front ends lay out the same: the filter row, the title with its
reading and the "About this page" button, one row of hero figures, and at
most four charts. What doesn't fit goes, in this order:

1. into **tabs inside a chart's card**, for views that answer neighbouring
   questions (approval by wallet | by capture type);
2. behind a **drill-through** from a chart to a detail view already filtered
   to what was clicked (a decline reason, a fraud day);
3. onto a **page of its own**, when a page has more than four charts' worth of
   questions (*Where* and *When* are two pages for that reason).

On a phone the page stacks and scrolls; the rule is for desktop screens.

## 2. Global filters

On every page, in one row above the content, kept in the web's URL:

| Filter | Values | Default |
|---|---|---|
| Period | month range, 2025-09 to 2026-08 | the whole window |
| Wallet | FOOD, MEAL, MOBILITY, HEALTH, HOME_OFFICE, EDUCATION, GIFT, PREMIUM | all |
| Network | proprietary (OWN) or brand (VISA, MASTERCARD, ELO) | all |
| Employer segment | SME, Middle, Corporate, Public | all |

A page may add filters of its own; it says so below.

## 3. Measures

Each measure is defined once here, from counts and sums, so any filter
combination adds up (ADR-002).

### Volume

| Measure | Definition |
|---|---|
| Attempts | purchases and withdrawals. Reversals are not attempts: they undo an approved purchase and are never declined |
| Approved | attempts with `response_code = '00'` |
| TPV | total payment volume: amount of approved attempts, gross (`v1.0.0`: R$ 292.3 M) |
| Reversals | amount of reversals (`v1.0.0`: R$ 1.2 M) |
| Net spending | TPV − reversals: what left the wallets (`v1.0.0`: R$ 291.1 M) |
| Median ticket | median amount of approved purchases, with the interquartile range; interpolated from log-spaced amount bins, ten per decade, in both front ends, so they agree to the cent (`v1.0.0`: within 0.6% of the exact median) |
| Average ticket | TPV ÷ approved; shown beside the median, never alone |

TPV is the headline figure, as issuers report it; reversals and net spending
sit beside it where the difference matters. Amounts are right-skewed (a few
large purchases pull the mean up: home office, mean R$ 173.50 against a median
of R$ 103.15), so the median is the typical ticket and the mean is context.

### Approval and declines

| Measure | Definition |
|---|---|
| Approval rate | approved ÷ attempts, by count (`v1.0.0`: 87.61%) |
| Declines | attempts − approved |
| Declined value | amount of declined attempts: the volume at stake |
| Decline family | who caused the decline, from `decline_reason` (below) |

| Family | Reasons | `v1.0.0` share of declines |
|---|---|---|
| Cardholder | insufficient balance, daily limit, wrong PIN, card or wallet inactive, blocked or cancelled, wallet not on card, cardholder inactive or terminated | 64.0% |
| Acceptance rules | wallet not accepted at the establishment's CNAE, no wallet for the MCC, MCC not accepted by the brand | 22.5% |
| Establishment | establishment inactive, suspended or terminated, terminal inactive or in maintenance, before accreditation or installation, capture not supported | 13.4% |

The dataset has no technical declines (timeouts, system failures); the
families would gain a fourth if a dataset version adds them.

### Credit and balance

| Measure | Definition |
|---|---|
| Credited | monthly credits to wallets (`fact_balance_movements`, `credit`), including the pro-rata first credit and the year-end extra (`v1.0.0`: R$ 372.7 M) |
| Credit used | net spending ÷ credited, per wallet and month |
| Propensity to spend | slope of a wallet-month's spending on its credit: reais spent per real credited |
| Days to exhaustion | the day by which half of the wallet-months have spent half, or 90%, of their month's credit, from a survival curve (section 4); none when most never do |
| Balance-driven declines | declines for insufficient balance ÷ attempts |

### Fraud and disputes

| Measure | Definition |
|---|---|
| Fraud rate | approved fraudulent attempts ÷ approved (`v1.0.0`: 0.288%) |
| Fraud amount | amount of approved fraudulent attempts |
| Fraud blocked | P(declined \| fraud): declined fraudulent attempts ÷ fraudulent attempts (`v1.0.0`: 50.5%) |
| Fraud among declines | P(fraud \| declined): fraudulent declines ÷ declines (`v1.0.0`: 2.1%) |
| Anomalous fraud day | a day whose fraud count is improbable under a Poisson baseline (section 4) |
| Disputes | approved attempts the cardholder contested, split into fraud and legitimate purchases contested by mistake |

## 4. Statistical methods

What each method answers here, where it appears, and what it assumes. Each
was tried on the data first; only those that show something real are kept.

| Method | Question it answers | Page | Assumptions and caveats |
|---|---|---|---|
| Median, quartiles, IQR, boxplot | What is a typical purchase, and how spread are they? | Where, Overview | Amounts are skewed, so median over mean. Interpolated from amount bins in both front ends (section 3) |
| Histogram | What shape do ticket amounts have? | Where | Log-spaced bins: amounts span R$ 0.10 to R$ 5,000 |
| Conditional probability | How likely is a decline given a wallet, a capture type or a network? | Declines, Network | Read as rates within a group, not causes |
| Bayes | Of the fraud, how much is blocked, and of the blocks, how much is fraud? | Fraud | P(declined \| fraud) = 50.5% while P(fraud \| declined) = 2.1%: the two read differently and both are shown |
| Poisson baseline | Which days had an unusual amount of fraud? | Fraud | Expected count = mean of the previous 28 days; a day is flagged when P(X ≥ observed) < 0.1%. Fraud is over-dispersed (daily mean 79, variance 4,217): it comes in bursts, which is what the flags reveal, so Poisson is the "no attack" baseline, not a model of fraud |
| Correlation and linear regression | How much of a credit turns into spending, per wallet? | Credit | One point per wallet-month, months with no spending included. `v1.0.0`: MEAL spends R$ 0.86 per real credited (r = 0.50), HOME_OFFICE R$ 0.66 (r = 0.29). Association, not cause |
| Confidence interval for a proportion (Wilson) | Is a small group's rate different, or is it noise? | Declines, Network | Shown only where a group is small (a wallet in one state, PREMIUM); the large totals are exact (below) |
| Pareto (80/20) | Which few reasons explain most declines? | Declines | Bars ranked with the cumulative share |
| Survival curve (Kaplan–Meier) | How long does a month's credit last? | Credit | Months whose credit never reaches the threshold are censored at month end, not dropped: dropping them gave "half is gone by day 13", while with them MEAL takes until day 15, FOOD day 21, and most EDUCATION, HEALTH and HOME_OFFICE months never spend half. As every censoring falls at month end, the estimate is 1 − events ÷ all wallet-months |
| Statistical process control (Laney p′-chart) | Is this month's approval rate within normal variation? | Overview | A classic p-chart flags every month: with ~400,000 attempts a month its limits are ±0.16 pp, while months vary from 85.3% to 90.3%. Laney's p′-chart widens the limits by the variation actually seen between months (the moving range of their z-scores) |
| Concentration (share of TPV in the top fifth of establishments) | Is spending spread out or concentrated? | Where | Over establishments, never naming one. Over the whole window: only the wallet filter applies, in both front ends, as one row per establishment for every filter would be too large for the web |

**Population, not sample.** The dataset is every transaction of the simulated
issuer in the window, so its totals and rates are exact, not estimates:
they carry no confidence interval, and a hypothesis test adds nothing. With
millions of attempts any difference is "significant"; the pages show how
large a difference is (in percentage points or reais), not a p-value.
Intervals appear only where a rate is read as the behaviour of a small group.

**Left out on purpose.**

- Decomposing a change in approval into mix and rate: the brands' share is
  flat at about 17% all year, so mix explains nothing here.
- t-tests between groups: see *population, not sample*.
- Anything causal: the data are observational; no experiment was run.

## 5. Pages

### 5.1 Overview

*How much is moving, and how is it going?*

- Hero figures: TPV, approved attempts, approval rate, median ticket (with
  the average beside it), fraud rate; each with its change against the
  previous period of the same length, labelled with that period.
- TPV by month (bars).
- Approval rate by month as a Laney p′-chart: the rate, the window's centre
  line and its control limits.
- TPV by wallet (ranked bars).
- Limits: the window is one year, so there is no year-on-year comparison.

### 5.2 Declines

*Why are attempts declined, and how much is at stake?*

- Declines and declined value by family (cardholder, acceptance rules,
  establishment).
- Pareto of declines by reason, coloured by family; a reason drills through
  to its detail.
- Approval rate by wallet | by capture type (tabs), with Wilson intervals
  where a group is small.
- Declines by family over time.
- Page filter: capture type (chip, contactless, mobile wallets, magnetic
  stripe, e-commerce).
- Limits: a decline reason is the issuer's answer, not proof of intent; the
  data don't show whether the cardholder tried again elsewhere.

### 5.3 Proprietary network and card brands

*How do the closed loop and the open loop compare: in share and in quality?*

The 2025 PAT decree (Decreto 12.712/2025) pushes large benefit networks
towards open arrangements and interoperability, so the comparison is a live
question.

- Share of attempts and TPV by network over time.
- Side by side for OWN and the brands: approval rate, median ticket, decline
  families, capture mix, fraud rate (`v1.0.0`: the brands approve more,
  88.7% against 87.4%, and carry about three times the fraud, 0.69% against
  0.21%).
- Acceptance-rule declines by network: CNAE rules on the proprietary network,
  MCC rules on the brands.
- The global Network filter does not apply on this page.
- Limits: the two networks serve different cards and programs, so a
  difference between them is not the effect of the network alone.

### 5.4 Where

*Where, and on what, is the benefit spent?*

- Ticket distribution by establishment category, in tabs: boxplots (median,
  quartiles) | histogram of amounts.
- TPV by state (ranked bars, 27 states).
- TPV by establishment category and wallet (ranked bars).
- Concentration: the share of TPV in the busiest fifth of establishments,
  over the whole window (only the wallet filter applies).
- Limits: the state is the establishment's; online purchases have one too,
  though the cardholder may be elsewhere.

### 5.5 When

*When is the benefit spent?*

- Attempts by hour and weekday (heatmap).
- TPV by day, marking national holidays, Christmas Eve and Black Friday
  (`v1.0.0`: the biggest days fall early in the month, right after the
  credit; lunch on weekdays, 12h–13h, is the peak hour).
- Limits: the window holds one Christmas and one Black Friday, so their effect
  is a single observation each, not a pattern.

### 5.6 Credit and balance

*How long does each month's credit last, and what happens when it runs out?*

- Credited against net spending, by month and wallet; credit used.
- Survival curve of the month's credit, one per wallet: the share of
  wallet-months that still have more than half, and more than 10%, of their
  credit by each day of the month (`v1.0.0`: half of MEAL's months have spent
  half their credit by day 15, FOOD's by day 21; most EDUCATION, HEALTH and
  HOME_OFFICE months never do).
- Propensity to spend by wallet: scatter of spending against credit per
  wallet-month, with the regression line, its slope and r.
- Balance-driven declines by day of the month (`v1.0.0`: 0.7% of attempts up
  to day 10, 9.3% after).
- The year-end extra credit (10 December) and its effect on December.
- Limits: the data show spending, not need; an unspent balance may be a
  choice, not a lack of places to use it.

### 5.7 Fraud and disputes

*How much is fraud, where does it come from, and how much is stopped?*

- Fraud rate and fraud amount by month.
- Fraud per day against its Poisson baseline, with anomalous days marked.
- Bayes, side by side: share of fraud that is blocked, and share of blocks
  that are fraud.
- By scenario (card not present, point of compromise, account takeover of a
  mobile wallet, intercepted card): count, amount, share blocked.
- Fraud by capture type and network.
- Disputes (a tab beside the scenarios): fraud against legitimate purchases
  contested by mistake.
- A flagged day drills through to its detail.
- Limits: `is_fraud` is the dataset's ground truth; a real issuer learns of
  most fraud only when it is disputed, weeks later.

## 6. Out of scope

- Individual people, cards or establishments: the dashboard shows groups,
  never a record.
- Operational views: pending items, reconciliation, settlement.
- Revenue: fees, interchange and MDR are not in the dataset.
- Targets: the dataset gives no basis for an approval target, so no target
  lines; the p-chart shows normal variation instead.

## 7. Decisions

| Topic | Decision |
|---|---|
| Approval rate | by count, reversals excluded from attempts |
| Volume | gross TPV as the headline; reversals and net spending beside it |
| Typical ticket | median with IQR; the mean only beside it |
| States | ranked bars, not a map |
| Inference | totals are exact (population); intervals only for small groups |
| Layout | one 1280 × 720 screen per page; tabs, drill-through or a new page for the rest |
| Pages in `v1.0.0` | all seven (decided 2026-12-21) |
