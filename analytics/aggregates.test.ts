// Checks the web's aggregates against the reference values, which are
// computed from the full dataset by another path (analytics/reference_values.sql).
// Needs npm run data and npm run aggregates first; run with npm run test:data.

import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { asyncBufferFromFile, parquetReadObjects } from "hyparquet";
import { describe, expect, it } from "vitest";
import { binnedQuantile } from "../web/src/data/binned-quantile.ts";

const AGGREGATES_DIR = "web/public/data";
const REFERENCE_DIR = "analytics/reference_values";
// ADR-002: the browser loads every aggregate, so all of them together stay
// at a few megabytes
const MAX_TOTAL_BYTES = 5_000_000;

type Row = Record<string, string | number | boolean | Date | null>;

async function aggregate(name: string): Promise<Row[]> {
  const file = await asyncBufferFromFile(
    join(AGGREGATES_DIR, `${name}.parquet`),
  );
  return (await parquetReadObjects({ file })) as Row[];
}

async function reference(name: string): Promise<Row[]> {
  const text = await readFile(join(REFERENCE_DIR, `${name}.json`), "utf8");
  return JSON.parse(text) as Row[];
}

// Money in whole cents, so sums of floating-point amounts compare exactly
const cents = (amount: unknown) => Math.round(Number(amount) * 100);

const keyOf = (row: Row, keys: string[]) =>
  JSON.stringify(
    keys.map((k) => {
      const value = row[k];
      return value instanceof Date ? value.toISOString().slice(0, 10) : value;
    }),
  );

/** Sums the measures of rows by the given columns; money in cents. */
function sumBy(
  rows: Row[],
  keys: string[],
  measures: string[],
  money: string[] = [],
): Map<string, Record<string, number>> {
  const totals = new Map<string, Record<string, number>>();
  for (const row of rows) {
    const key = keyOf(row, keys);
    const sum =
      totals.get(key) ?? Object.fromEntries(measures.map((m) => [m, 0]));
    for (const m of measures) {
      sum[m] =
        (sum[m] ?? 0) + (money.includes(m) ? cents(row[m]) : Number(row[m]));
    }
    totals.set(key, sum);
  }
  return totals;
}

const nonReversal = (row: Row) => row.transaction_type !== "reversal";

describe("dataset", () => {
  it("is the version pinned in dataset.version", async () => {
    const pinned = await readFile("dataset.version", "utf8");
    const downloaded = await readFile("data/.dataset-version", "utf8");
    expect(downloaded.trim()).toBe(pinned.trim());
  });
});

describe("transactions", () => {
  it("by month, transaction type and outcome", async () => {
    const keys = ["month", "transaction_type", "approved"];
    const measures = ["transactions", "amount"];
    expect(
      sumBy(await aggregate("transactions"), keys, measures, ["amount"]),
    ).toEqual(
      sumBy(await reference("transactions_by_month"), keys, measures, [
        "amount",
      ]),
    );
  });

  it("every decline has a family (analytics/decline_families.csv)", async () => {
    const unmapped = (await aggregate("transactions")).filter(
      (r) => !r.approved && r.decline_family === null,
    );
    expect(unmapped.map((r) => r.decline_reason)).toEqual([]);
  });

  it("declines by reason", async () => {
    const declined = (await aggregate("transactions")).filter(
      (r) => !r.approved,
    );
    const keys = ["decline_reason"];
    const measures = ["transactions", "amount"];
    expect(sumBy(declined, keys, measures, ["amount"])).toEqual(
      sumBy(await reference("declines_by_reason"), keys, measures, ["amount"]),
    );
  });

  it("fraud and disputes by outcome", async () => {
    const keys = ["is_fraud", "disputed", "approved"];
    const measures = ["transactions", "amount"];
    expect(
      sumBy(await aggregate("transactions"), keys, measures, ["amount"]),
    ).toEqual(sumBy(await reference("fraud"), keys, measures, ["amount"]));
  });
});

describe("where", () => {
  it("approved volume by state", async () => {
    const keys = ["state"];
    const measures = ["transactions", "amount"];
    expect(
      sumBy(await aggregate("by_state"), keys, measures, ["amount"]),
    ).toEqual(sumBy(await reference("by_state"), keys, measures, ["amount"]));
  });

  it("median ticket by category, interpolated from the amount bins", async () => {
    const bins = await aggregate("ticket_bins");
    for (const { category, median_amount } of await reference(
      "median_ticket",
    )) {
      const median = binnedQuantile(
        bins
          .filter((b) => b.category === category)
          .map((b) => ({
            bin: Number(b.amount_bin),
            count: Number(b.transactions),
          })),
        0.5,
      );
      expect(cents(median), String(category)).toBe(cents(median_amount));
    }
  });

  it("the amount bins hold every approved purchase", async () => {
    const purchases = (await reference("transactions_by_month")).filter(
      (r) => r.transaction_type === "purchase" && r.approved,
    );
    const keys = ["month"];
    const measures = ["transactions", "amount"];
    expect(
      sumBy(await aggregate("ticket_bins"), keys, measures, ["amount"]),
    ).toEqual(sumBy(purchases, keys, measures, ["amount"]));
  });

  it("the establishments hold all the approved volume", async () => {
    const [byEstablishment, byState] = await Promise.all([
      aggregate("by_establishment"),
      reference("by_state"),
    ]);
    const total = (rows: Row[]) =>
      rows.reduce((s, r) => s + cents(r.amount), 0);
    expect(total(byEstablishment)).toBe(total(byState));
  });
});

describe("when", () => {
  it("attempts by weekday and hour", async () => {
    const keys = ["weekday", "hour"];
    expect(sumBy(await aggregate("by_hour"), keys, ["attempts"])).toEqual(
      sumBy(await reference("by_hour"), keys, ["attempts"]),
    );
  });

  it("daily fraud", async () => {
    const daily = (await aggregate("daily")).filter(
      (r) => Number(r.fraud_attempts) > 0,
    );
    expect(sumBy(daily, ["day"], ["fraud_attempts"])).toEqual(
      sumBy(await reference("fraud_by_day"), ["day"], ["fraud_attempts"]),
    );
  });

  it("daily attempts and approved volume add up to the months", async () => {
    const daily = (await aggregate("daily")).map((r) => ({
      ...r,
      month: (r.day as Date).toISOString().slice(0, 7),
    }));
    const months = (await reference("transactions_by_month")).filter(
      nonReversal,
    );
    const attempts = sumBy(months, ["month"], ["transactions"]);
    const approved = sumBy(
      months.filter((r) => r.approved),
      ["month"],
      ["transactions", "amount"],
      ["amount"],
    );
    const fromDaily = sumBy(
      daily,
      ["month"],
      ["attempts", "approved", "amount"],
      ["amount"],
    );
    for (const [month, totals] of fromDaily) {
      expect(totals.attempts, month).toBe(attempts.get(month)?.transactions);
      expect(totals.approved, month).toBe(approved.get(month)?.transactions);
      expect(totals.amount, month).toBe(approved.get(month)?.amount);
    }
  });
});

describe("credit", () => {
  it("credited by month and wallet", async () => {
    const keys = ["month", "wallet_id"];
    const credited = [
      ...sumBy(
        await reference("credit_by_month"),
        keys,
        ["credited"],
        ["credited"],
      ),
    ].filter(([, t]) => (t.credited ?? 0) > 0);
    expect(
      sumBy(await aggregate("credit"), keys, ["credited"], ["credited"]),
    ).toEqual(new Map(credited));
  });

  it("every wallet-month is in the survival counts and the scatter", async () => {
    const [credit, survival, scatter] = await Promise.all([
      aggregate("credit"),
      aggregate("credit_survival"),
      aggregate("credit_scatter"),
    ]);
    const keys = ["month", "wallet_id"];
    const expected = sumBy(credit, keys, ["wallet_months"]);
    for (const threshold of ["half", "90"]) {
      expect(
        sumBy(
          survival.filter((r) => r.threshold === threshold),
          keys,
          ["wallet_months"],
        ),
        threshold,
      ).toEqual(expected);
    }
    expect(sumBy(scatter, keys, ["wallet_months"])).toEqual(expected);
  });
});

describe("aggregates", () => {
  it(`stay under ${MAX_TOTAL_BYTES / 1_000_000} MB in total`, async () => {
    const files = (await readdir(AGGREGATES_DIR)).filter((name) =>
      name.endsWith(".parquet"),
    );
    const sizes = await Promise.all(
      files.map(async (name) => (await stat(join(AGGREGATES_DIR, name))).size),
    );
    expect(files.length).toBeGreaterThan(0);
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThan(
      MAX_TOTAL_BYTES,
    );
  });
});
