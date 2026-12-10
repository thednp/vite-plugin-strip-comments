import type { Plugin } from "vite";

export type StripCommentsPlugin = Plugin<StripCommentsConfig> & {
  name: "vite-plugin-strip-comments";
  enforce: "pre" | "post" | undefined;
  apply: "build";
  transform: (
    code: string,
    id?: string,
  ) => {
    code: string;
    map: string | null;
  };
  renderChunk: (code: string) => {
    code: string;
    map: null;
  } | null;
};

export type StripCommentsConfig = {
  type: "none" | "keep-legal" | "keep-jsdoc" | "coverage";
  enforce?: "pre" | "post";
};

const StripCommentsDefaultConfig: StripCommentsConfig = {
  type: "keep-legal",
  enforce: "pre",
};

const LEGAL_REGEX = /\/\*!\s*|\/\/!\s*|@(?:legal|license|copyright)\b/;
// Block comments may run to EOF when unterminated ((?![\s\S]) alternative),
// which keeps matching linear instead of rescanning at every `/*` start.
// The line-comment guard refuses `//` right after a quote or `:` so strings
// like `"https://…"`, `"ftp://…"`, and `"//cdn/…"` are not truncated.
const COMMENT_REGEX = /\/\*[\s\S]*?(?:\*\/|(?![\s\S]))|(?<!["'`/:])\/\/.*(?=\n)?/gm;
// Functional annotations are code, not comments: tree-shaking hints and
// sourcemap references must survive (except in `none` mode, which strips all).
const FUNCTIONAL_REGEX = /@__PURE__|#__PURE__|@__NO_SIDE_EFFECTS__|sourceMappingURL\s*=/;
// Coverage directives/instrumentation from istanbul, c8, v8 and Node's native
// coverage (`node:coverage`), e.g. `istanbul ignore next`, `c8 ignore next 3`,
// `v8 ignore start`, `node:coverage ignore stop`. Suffix-agnostic on purpose:
// next/if/else/start/stop/end/file and future variants are all matched.
const COVERAGE_REGEX =
  /\b(?:istanbul|c8|v8|nyc|node:coverage)\s+ignore\b|__coverage__|\bcov_[a-z0-9_]+\b/i;

const shouldStrip = (comment: string, type: StripCommentsConfig["type"]) => {
  if (type === "none") {
    return true;
  }
  // Coverage hints are tool directives, never legal/JSDoc documentation, so
  // they are stripped in every mode (even with `@preserve`, `/*!` or `/**`).
  if (COVERAGE_REGEX.test(comment)) {
    return true;
  }
  if (FUNCTIONAL_REGEX.test(comment)) {
    return false;
  }
  switch (type) {
    case "coverage":
      // strip coverage comments only, keep everything else
      return false;
    case "keep-jsdoc":
      return !comment.startsWith("/**") && !LEGAL_REGEX.test(comment);
    case "keep-legal":
      return !LEGAL_REGEX.test(comment);
  }
};

/**
 * Strip comments plugin for Vite gives you more control over which comments
 * are removed and which comments stay in your bundle.
 *
 * NOTES:
 * - the plugin should be compatible with rollup, rolldown, tsup, tsdown;
 * - make sure to disable other plugins or options to strip comment to prevent
 * overprocessing and long build times.
 * @param config The plugin configuration
 * @property config.type The type of strip to perform: "none" removes all comments, "keep-legal" (default) keeps legal comments, "keep-jsdoc" also keeps JSDoc, "coverage" removes only coverage comments (istanbul/c8/v8/node:coverage hints and instrumentation artifacts) and keeps everything else
 * @property config.enforce The step in which the strip should happen (default is "pre")
 * @returns The vite plugin itself
 * @see https://github.com/thednp/vite-plugin-strip-comments#readme
 *
 * @example
 * ```ts
 * import { defineConfig } from "vite"
 * import strip from "vite-plugin-strip-comments"
 *
 * export default defineConfig({
 *   // using default configuration
 *   plugins:[strip()]
 * })
 * ```
 */
const stripComments = (config: Partial<StripCommentsConfig> = {}) => {
  const cfg: StripCommentsConfig = {
    type:
      (["none", "keep-legal", "keep-jsdoc", "coverage"] as const).find((x) => x === config.type) ??
      StripCommentsDefaultConfig.type,
    enforce:
      (["pre", "post"] as const).find((x) => x === config.enforce) ??
      StripCommentsDefaultConfig.enforce,
  };

  return {
    name: "vite-plugin-strip-comments",
    enforce: cfg.enforce,
    apply: "build",
    transform(code: string, id?: string): { code: string; map: null } {
      /* istanbul ignore if @preserve */
      if (
        !id ||
        /(?:^|[/\\])node_modules[/\\]/.test(id) ||
        !/\.([jt]sx?)$/.test(id) ||
        id === "\x00rolldown/runtime.js"
      ) {
        return { code, map: null };
      }
      const result = code.replace(COMMENT_REGEX, (comment) =>
        shouldStrip(comment, cfg.type) ? "" : comment,
      );

      return { code: result, map: null };
    },
    renderChunk(code: string): { code: string; map: null } | null {
      // Final safety net for `coverage` mode: blank coverage comments left in
      // the bundled chunk by dependencies or other plugins (transform skips
      // `node_modules`). Blanking preserves line/column positions, so a null
      // map stays valid. Other modes keep their transform-only behavior.
      if (cfg.type !== "coverage") {
        return null;
      }
      return {
        code: code.replace(COMMENT_REGEX, (comment) =>
          COVERAGE_REGEX.test(comment) ? comment.replace(/[^\r\n]/g, " ") : comment,
        ),
        map: null,
      };
    },
  } satisfies StripCommentsPlugin;
};

export default stripComments;
