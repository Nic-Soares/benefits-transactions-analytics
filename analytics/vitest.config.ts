import { defineConfig } from "vitest/config";

// Tests of the data (npm run test:data): they read data/ and the built
// aggregates, so they run apart from the app's unit tests, after
// npm run data and npm run aggregates.
export default defineConfig({
  test: {
    root: ".",
    include: ["analytics/**/*.test.ts"],
  },
});
