// Lets Node run scripts/generate-tokens.ts, which imports Material Color
// Utilities 0.4.0: that package imports some of its own modules without the
// .js extension Node's ESM resolver requires
// (https://github.com/material-foundation/material-color-utilities/issues/195).
// Bundlers don't mind, so only Node scripts load this, with `node --import`.
// When a relative import isn't found, it is retried with .js. Drop this file
// once a release fixes the issue (docs/runbooks/dependency-upgrades.md).

import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      const notFound =
        (error as NodeJS.ErrnoException).code === "ERR_MODULE_NOT_FOUND";
      if (!notFound || !specifier.startsWith(".")) throw error;
      return nextResolve(`${specifier}.js`, context);
    }
  },
});
