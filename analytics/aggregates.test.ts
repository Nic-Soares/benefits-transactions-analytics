// Checks the web's aggregates against the reference values computed from the
// full dataset (analytics/reference_values.sql). Needs npm run data and
// npm run aggregates first; run with npm run test:data.

import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { asyncBufferFromFile, parquetReadObjects } from "hyparquet";
import { beforeAll, describe, expect, it } from "vitest";

const AGGREGATES_DIR = "web/public/data";
const REFERENCE_DIR = "analytics/reference_values";
// ADR-002: the browser loads every aggregate, so all of them together stay
// at a few megabytes
const MAX_TOTAL_BYTES = 5_000_000;

interface TransactionsMonthly {
  month: string;
  wallet_id: string | null;
  transaction_type: string;
  approved: boolean;
  decline_reason: string | null;
  is_fraud: boolean;
  disputed: boolean;
  transactions: number;
  amount: number;
}

interface Totals {
  transactions: number;
  amount: number;
}

type Reference<K extends string> = Record<K, string | boolean | null> & Totals;

async function readReference<K extends string>(
  name: string,
): Promise<Reference<K>[]> {
  const text = await readFile(join(REFERENCE_DIR, `${name}.json`), "utf8");
  return JSON.parse(text) as Reference<K>[];
}

// Money in whole cents, so sums of floating-point amounts compare exactly
const cents = (amount: number) => Math.round(amount * 100);

// Sums the aggregate's rows by the given columns, keyed as the reference is
function totalsBy<K extends keyof TransactionsMonthly>(
  rows: TransactionsMonthly[],
  keys: K[],
): Map<string, Totals> {
  const totals = new Map<string, Totals>();
  for (const row of rows) {
    const key = JSON.stringify(keys.map((k) => row[k]));
    const sum = totals.get(key) ?? { transactions: 0, amount: 0 };
    sum.transactions += row.transactions;
    sum.amount += cents(row.amount);
    totals.set(key, sum);
  }
  return totals;
}

function referenceBy<K extends string>(
  rows: Reference<K>[],
  keys: K[],
): Map<string, Totals> {
  return new Map(
    rows.map((row) => [
      JSON.stringify(keys.map((k) => row[k])),
      { transactions: row.transactions, amount: cents(row.amount) },
    ]),
  );
}

let transactions: TransactionsMonthly[];

beforeAll(async () => {
  const file = await asyncBufferFromFile(
    join(AGGREGATES_DIR, "transactions_monthly.parquet"),
  );
  transactions = (await parquetReadObjects({
    file,
  })) as unknown as TransactionsMonthly[];
});

describe("dataset", () => {
  it("is the version pinned in dataset.version", async () => {
    const pinned = await readFile("dataset.version", "utf8");
    const downloaded = await readFile("data/.dataset-version", "utf8");
    expect(downloaded.trim()).toBe(pinned.trim());
  });
});

describe("transactions_monthly matches the reference values", () => {
  it("by month, transaction type and outcome", async () => {
    const keys = ["month", "transaction_type", "approved"] as const;
    const reference = await readReference<(typeof keys)[number]>(
      "transactions_by_month",
    );
    expect(totalsBy(transactions, [...keys])).toEqual(
      referenceBy(reference, [...keys]),
    );
  });

  it("declines by reason", async () => {
    const keys = ["decline_reason"] as const;
    const reference =
      await readReference<(typeof keys)[number]>("declines_by_reason");
    const declined = transactions.filter((row) => !row.approved);
    expect(totalsBy(declined, [...keys])).toEqual(
      referenceBy(reference, [...keys]),
    );
  });

  it("fraud and disputes by outcome", async () => {
    const keys = ["is_fraud", "disputed", "approved"] as const;
    const reference = await readReference<(typeof keys)[number]>("fraud");
    expect(totalsBy(transactions, [...keys])).toEqual(
      referenceBy(reference, [...keys]),
    );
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
