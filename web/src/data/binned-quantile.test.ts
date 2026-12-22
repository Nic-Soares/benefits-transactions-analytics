import { describe, expect, it } from "vitest";
import { binnedQuantile } from "./binned-quantile";

describe("binnedQuantile", () => {
  it("is null for no amounts", () => {
    expect(binnedQuantile([], 0.5)).toBeNull();
    expect(binnedQuantile([{ bin: 10, count: 0 }], 0.5)).toBeNull();
  });

  it("interpolates on the log scale within the bin", () => {
    // One bin, R$ 10 to R$ 12.59: the median is its geometric middle
    const median = binnedQuantile([{ bin: 10, count: 4 }], 0.5);
    expect(median).toBeCloseTo(10 ** 1.05, 10);
  });

  it("finds the bin that holds the quantile", () => {
    const bins = [
      { bin: 10, count: 1 },
      { bin: 20, count: 2 },
      { bin: 30, count: 1 },
    ];
    // Two of four amounts sit below the middle of bin 20 (R$ 100–125.89)
    expect(binnedQuantile(bins, 0.5)).toBeCloseTo(10 ** 2.05, 10);
    expect(binnedQuantile(bins, 0)).toBeCloseTo(10, 10);
    expect(binnedQuantile(bins, 1)).toBeCloseTo(10 ** 3.1, 10);
  });

  it("adds up bins that repeat, as filtered rows do", () => {
    const split = [
      { bin: 15, count: 3 },
      { bin: 15, count: 1 },
    ];
    expect(binnedQuantile(split, 0.25)).toBeCloseTo(
      binnedQuantile([{ bin: 15, count: 4 }], 0.25) ?? 0,
      10,
    );
  });

  it("rejects a quantile outside [0, 1]", () => {
    expect(() => binnedQuantile([{ bin: 1, count: 1 }], 1.5)).toThrow(
      RangeError,
    );
  });
});
