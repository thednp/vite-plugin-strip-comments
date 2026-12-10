# vite-plugin-strip-comments

[![Coverage Status](https://coveralls.io/repos/github/thednp/vite-plugin-strip-comments/badge.svg)](https://coveralls.io/github/thednp/vite-plugin-strip-comments)
[![ci](https://github.com/thednp/vite-plugin-strip-comments/actions/workflows/ci.yml/badge.svg)](https://github.com/thednp/vite-plugin-strip-comments/actions/workflows/ci.yml)
[![NPM Version](https://img.shields.io/npm/v/vite-plugin-strip-comments.svg)](https://www.npmjs.com/package/vite-plugin-strip-comments)
[![NPM Downloads](https://img.shields.io/npm/dm/vite-plugin-strip-comments.svg)](http://npm-stat.com/charts.html?package=vite-plugin-strip-comments)

A very simple Vite plugin for stripping comments in your production code. Some comments just don't get removed no matter what minify options you set, especially `/* istanbul ignore */` flags. Keep in mind this is experimental, please **use with caution**.

> NOTES

- this plugin should be compatible with rollup, rolldown, tsup and tsdown as well.
- make sure to disable other plugins or options to strip comment to prevent overprocessing and long build times.

## Install

```bash
pnpm install -D vite-plugin-strip-comments
```

```bash
yarn add -D vite-plugin-strip-comments
```

```bash
npm install -D vite-plugin-strip-comments
```

```bash
deno add -D npm:vite-plugin-strip-comments@latest
```

## Usage

### Configuration

```ts
// vite.config.ts
// tsdown.config.ts
// rolldown.config.ts
import { defineConfig } from "vite"; // from "vite", "tsdown", or "rolldown"
import strip from "vite-plugin-strip-comments";

export default defineConfig({
  plugins: [
    // ... other plugins
    strip(),
    // using default configuration
  ],
});
```

### Options

- `type`: "none" | "keep-jsdoc" | "keep-legal" (default) | "coverage" - changes the behavior of the transform function
  - **none** removes all comments
  - **keep-legal** remove all comments except those which contain `@copyright`, `@legal` or `@license`, a very good practice to allow open source to shine yes? Functional annotations (`@__PURE__`, `@__NO_SIDE_EFFECTS__`, `sourceMappingURL`) are also preserved in the keep modes (they are stripped only by `none`)
  - **keep-jsdoc** remove all comments except legal (described above) and JSDoc
  - **coverage** removes _only_ coverage comments and keeps everything else (ordinary, legal and JSDoc comments included) - handy when your bundler is configured to preserve comments (e.g. `comments: true`) and you still don't want coverage directives in the output
- `enforce`: "pre" (default) | "post" - determines where in the compilation pipeline the plugin should work;

### Coverage comments

Coverage directives are tool instructions, never documentation, so they are removed in **every** mode - even when disguised as legal (`/*! ... */`, `@license`) or JSDoc (`/** ... */`) comments, or carrying `@preserve`. Recognized patterns (case-insensitive, any suffix such as `next`, `if`, `else`, `start`, `stop`, `end` or `file`, optionally followed by a line count and/or a `-- reason`):

- istanbul / nyc: `/* istanbul ignore next @preserve */`
- c8: `/* c8 ignore next 3 */`, `/* c8 ignore start */` / `stop`
- V8: `/* v8 ignore next -- reason */`
- Node native coverage: `/* node:coverage ignore next 2 */`
- instrumentation artifacts inside comments: `__coverage__`, `cov_<hash>`

In `coverage` mode the plugin also blanks any coverage comments left in the final bundled chunk (e.g. coming from dependencies or other plugins) via `renderChunk`. Blanking replaces comment characters with spaces while preserving newlines, so line/column positions and sourcemaps stay valid.

```ts
plugins: [strip({ type: "coverage" })];
```

## Development

This repo uses Vite+ (`vp`) with a single consolidated `vite.config.ts` holding the `test`, `pack`, `fmt` and `lint` blocks:

```bash
vp install # install dependencies
vp test # run tests with coverage (canonical command)
vp check src/index.ts src/index.test.ts # format/lint/type-check touched files
vp pack # build dist/
```

Throwaway harnesses, reproductions and scratch builds belong in the gitignored `TMP/` folder (see `TMP/e2e-harness/` for an example), never in the repo root. AI agents: see [AGENTS.md](./AGENTS.md) for repo conventions and invariants, and [llms.txt](./llms.txt) for a concise LLM-oriented summary of the API.

## Contributions

- Found a problem, [report](https://github.com/thednp/vite-plugin-strip-comments/issues) the problem. Thank you!
- Found a fix? Clone, install, apply fix and commit. Thank you!

## License

**vite-plugin-strip-comments** is released under the [MIT License](https://github.com/thednp/vite-plugin-strip-comments/blob/master/LICENSE).
