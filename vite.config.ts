import { defineConfig } from "vitest/config";

// The web dashboard lives in web/: Vite serves and builds from there, and the
// Worker in wrangler.jsonc serves the build output, web/dist.
export default defineConfig({
  root: "web",
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },

  // Tests (Vitest) sit next to the code they test. Until the app exists
  // there are none, which is not a failure.
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    passWithNoTests: true,
  },
});
