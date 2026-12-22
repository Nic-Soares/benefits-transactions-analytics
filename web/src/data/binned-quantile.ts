// Quantiles of amounts that the aggregates keep only as counts in
// log-spaced bins: ten per decade, bin b holding amounts in
// [10^(b/10), 10^((b+1)/10)) (analytics/aggregates.sql). Within the bin that
// holds the quantile, amounts are taken as spread evenly on the log scale.
// Both front ends compute the median this way (docs/report-spec.md); in
// dataset v1.0.0 it is within 0.6% of the exact median.

export const BINS_PER_DECADE = 10;

export interface AmountBin {
  bin: number;
  count: number;
}

/** The q-quantile (0.5 = median) of binned amounts; null when empty. */
export function binnedQuantile(bins: AmountBin[], q: number): number | null {
  if (q < 0 || q > 1) throw new RangeError(`quantile ${q} is outside [0, 1]`);
  const counts = new Map<number, number>();
  for (const { bin, count } of bins) {
    counts.set(bin, (counts.get(bin) ?? 0) + count);
  }
  const ordered = [...counts].sort(([a], [b]) => a - b);
  const total = ordered.reduce((sum, [, count]) => sum + count, 0);
  if (total === 0) return null;

  const target = total * q;
  let before = 0;
  for (const [bin, count] of ordered) {
    if (count > 0 && before + count >= target) {
      const fraction = (target - before) / count;
      return 10 ** ((bin + fraction) / BINS_PER_DECADE);
    }
    before += count;
  }
  const [lastBin] = ordered[ordered.length - 1] ?? [0];
  return 10 ** ((lastBin + 1) / BINS_PER_DECADE);
}
