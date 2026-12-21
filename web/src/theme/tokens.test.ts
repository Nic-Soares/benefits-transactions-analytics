// The chart colors must stay readable on the surface charts sit on
// (surface-container-low, the card color) in both themes: 3:1, WCAG's
// minimum for graphics. The rest of the dataviz checks (lightness band,
// color-blind separation) ran when the palette was chosen (ADR-003); this
// guards against a change to the key colors moving the surface under it.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

// The standard-contrast block: the first one, before "Medium contrast"
const standard = css.slice(0, css.indexOf("/* Medium contrast */"));

function lightDark(block: string, variable: string): [string, string] {
  const match = block.match(
    new RegExp(`${variable}: light-dark\\((#[0-9a-f]{6}), (#[0-9a-f]{6})\\)`),
  );
  if (!match?.[1] || !match[2]) throw new Error(`${variable} not found`);
  return [match[1], match[2]];
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const [r = 0, g = 0, b = 0] = channels;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

const [surfaceLight, surfaceDark] = lightDark(
  standard,
  "--md-sys-color-surface-container-low",
);

describe("chart series colors", () => {
  const series = Array.from({ length: 8 }, (_, i) => i + 1);

  it.each(series)("series %i clears 3:1 on the light surface", (n) => {
    const [light] = lightDark(css, `--app-chart-series-${n}`);
    expect(contrast(light, surfaceLight)).toBeGreaterThanOrEqual(3);
  });

  it.each(series)("series %i clears 3:1 on the dark surface", (n) => {
    const [, dark] = lightDark(css, `--app-chart-series-${n}`);
    expect(contrast(dark, surfaceDark)).toBeGreaterThanOrEqual(3);
  });
});
