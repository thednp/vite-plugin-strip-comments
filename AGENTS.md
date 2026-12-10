# AGENTS.md — vite-plugin-strip-comments

Guidance for AI agents working in this repository. Keep it accurate: when the
public API or workflow changes, update this file, `llms.txt`, `README.md`,
and `CHANGELOG.md` together.

## What this repo is

A tiny Vite/Rollup/Rolldown plugin that strips comments from production
builds. Runtime code is a single file with no runtime imports — its only
import is type-only (`import type { Plugin } from "vite"`), erased in
`dist/`; `vite` is still declared under `dependencies` in `package.json` so
consumers can resolve the plugin's types:

- `src/index.ts` — the whole plugin. Default export `stripComments(config?)`
  returning a Vite plugin; named types `StripCommentsConfig` and
  `StripCommentsPlugin`.
- `test/index.test.ts` — Vitest suite (plugin hooks are called directly).
- `test/fixtures/performanceNow.ts` — tiny `hrtime` helper used by one perf
  assertion.

Published artifacts (`main`/`module`/`types` in `package.json`) are built
into `dist/` as ESM + CJS + type declarations. `dist/` is tracked in git —
rebuild it with `vp pack` after source changes; never hand-edit it.

## Configuration layout

`vite.config.ts` (Vite+) is the single source of truth. It contains the
`test`, `pack`, `fmt`, and `lint` blocks:

- `test` — Vitest with the istanbul coverage provider, `include:
  ["src/index.ts"]` (coverage is expected to stay at 100%).
- `pack` — tsdown/Rolldown build of `src/index.ts` to `dist/`, using this
  plugin itself with `{ type: "keep-jsdoc" }`. `exports: false` keeps
  `package.json` `exports` manually maintained (per-condition `types` for
  ESM/CJS); with `exports: true` the build rewrites them without `types`.
- The previous separate `vitest.config.ts` / `tsdown.config.ts` files were
  removed in the consolidation. Do not resurrect them; edit
  `vite.config.ts` instead.
- `experiments/` contains legacy prototypes. Ignore it unless a task says
  otherwise.

## Commands (Vite+ `vp`)

Run `vp install` after pulling remote changes, before anything else.

- `vp test` — canonical test command (discovers `vite.config.ts`). The
  `test` npm script (`pnpm test`) wraps it after cleaning coverage output
  (`pnpm clean-coverage`).
- `vp check <paths...>` — format + lint + type-check (oxfmt/oxlint/tsc).
  Scope it to the files you touched, e.g.
  `vp check src/index.ts test/index.test.ts README.md`.
  A repo-wide `vp check` currently passes; it is still worth scoping for
  speed, and if a repo-wide run ever flags files you didn't touch, fix only
  yours (`git status` first) instead of running a broad `--fix`.
- `vp pack` — build `dist/` (the `build` npm script).
- Publishing (`vp pm publish …`, triggered by the publish workflow on
  release) runs `prepublishOnly`, which currently starts with
  `pnpm up --latest` — dependencies are updated after `vp check`/`vp test`
  already ran. Be aware before cutting a release.
- `vpx <file>` / `vp node <file>` — run throwaway TS/JS scripts.
- `vp toolchain`, `vp env doctor` — diagnose runtime/tooling problems;
  include `vp env doctor` output when asking for help with setup issues.

`vp <name>` runs a built-in command; `vp run <name>` runs a `package.json`
script or `vite.config.ts` task. Check `package.json`/`vite.config.ts` first.

## Harness / scratch work: use `TMP/`

All throwaway material — reproduction scripts, e2e harnesses, scratch build
inputs/outputs, downloaded samples — goes in the repo-root **`TMP/`**
folder (gitignored, see `.gitignore`). Never create temp files in the repo
root, `src/`, or anywhere tracked.

- Working example: `TMP/e2e-harness/` (`e2e.mjs` + `src/index.js`) builds a
  sample entry through Vite with this plugin in `coverage` mode.
- If a harness needs `vite` or the built plugin, symlink the repo's
  `node_modules` into the harness dir
  (`ln -s ../../node_modules TMP/e2e-harness/node_modules`) and import the
  plugin from `dist/index.mjs` (rebuild first with `vp pack`).
- Output left in `TMP/` is fine (it is ignored); just don't commit it, and
  delete any stray harness files accidentally created outside `TMP/`.

## Plugin behavior invariants (don't regress)

- `apply: "build"` only. `transform` skips modules with no `id`, ids with a
  `node_modules` **path segment** (not substring — `src/node_modules_utils.ts`
  must still be processed), non-`.ts/.tsx/.js/.jsx` ids, and
  `\x00rolldown/runtime.js`. The `/* istanbul ignore if @preserve */`
  comment above that guard is intentional — leave it.
- Matching is regex-based, not AST-based (no parser dependency).
  `COMMENT_REGEX` deliberately refuses `//` right after a quote or `:`
  (protects `"https://…"`, `"ftp://…"`, `"//cdn/…"` strings from truncation),
  and an unterminated block comment runs to EOF — without that EOF
  alternative, files full of `/*` rescanned quadratically (320 KB took
  1.5 s; now ~1 ms, see `TMP/audit/bench.mjs`). Known limitation:
  comment-like text inside string literals can still match. Keep changes
  regex-only and free of runtime imports.
- Functional annotations are code, not comments: `@__PURE__`, `#__PURE__`,
  `@__NO_SIDE_EFFECTS__`, and `sourceMappingURL=` are preserved in every
  mode except `"none"` (which strips all comments by definition). Coverage
  precedence still wins if a comment somehow contains both.
- `type` modes: `"none"` (strip all), `"keep-legal"` (default; keep
  `/*!`/`//!`/`@legal`/`@license`/`@copyright`), `"keep-jsdoc"` (also keep
  `/** … */`), `"coverage"` (strip only coverage comments, keep everything
  else). Invalid `type`/`enforce` values fall back to the defaults.
- **Coverage comments win in every mode**: istanbul/nyc/c8/v8/node:coverage
  `ignore …` hints plus `__coverage__` / `cov_<hash>` artifacts are stripped
  even inside legal or JSDoc comments. Matching is suffix-agnostic
  (`next|if|else|start|stop|end|file`, counts, `-- reason`) — don't
  enumerate suffixes.
- `transform` removes text and returns `map: null`. In `coverage` mode only,
  `renderChunk` additionally _blanks_ coverage comments in the final chunk
  (spaces, preserving `\r\n`) so positions/sourcemaps stay valid; other
  modes return `null` from `renderChunk` (no-op).
- Performance matters: the transform is a single-pass `replace` over
  module-level regexes, and a test asserts the sample transform stays
  ≤0.075 ms (best-of-20 — a single measurement spikes under load). Avoid
  per-call regex construction and multi-pass scans. Audit benchmarks live
  in `TMP/audit/` (`bench.mjs`, `probe.mjs`).
- No sourcemap generation: both hooks return `map: null`.

## Making changes

1. Edit `src/index.ts`; keep the change surgical and free of runtime imports.
2. Add/extend cases in `test/index.test.ts` next to the related tests
   (hooks are exercised by calling `plugin.transform(code, id)` /
   `plugin.renderChunk(code)` directly).
3. Run `vp check <touched files>` and `vp test`; keep coverage at 100%.
4. Run `vp pack` so the tracked `dist/` matches `src/`.
5. If the API, options, coverage patterns, or commands changed, update
   `README.md` (user docs), `llms.txt` (agent/LLM summary), and
   `CHANGELOG.md` (`[Unreleased]` section) in the same change.

## Vite+ reference

This project uses Vite+ (Vite + Rolldown + Vitest + tsdown + Oxlint + Oxfmt)
via the single `vp` CLI. Local docs live in `node_modules/vite-plus/docs`;
online at https://viteplus.dev/guide/. Run `vp help` or `vp <command> --help`
for command details.
