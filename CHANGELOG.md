# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
(pre-1.0: minor versions may break the API).

## [Unreleased]

## [0.1.0] - 2026-12-10

### Added

- New `type: "coverage"` mode that strips only coverage comments and keeps
  everything else. Recognizes istanbul/nyc, c8, and V8 (`v8 ignore …`) hints
  plus Node's native `node:coverage ignore …` hints — suffix-agnostic
  (`next`/`if`/`else`/`start`/`stop`/`end`/`file`, optional line counts and
  `-- reason` notes) — and `__coverage__` / `cov_<hash>` instrumentation
  artifacts inside comments. In this mode a `renderChunk` hook also blanks
  coverage comments left in the final bundled chunk (by dependencies or
  other plugins), replacing comment characters with spaces so line/column
  positions and sourcemaps stay valid.
- `AGENTS.md` with repo conventions for AI agents, including the rule that
  scratch/harness work belongs in the gitignored `TMP/` folder.
- `llms.txt` with a concise LLM-oriented summary of the package, API, and
  development workflow.
- `workflow_dispatch` trigger with a `dry_run` input on the publish
  workflow, so the publish pipeline can be rehearsed without cutting a
  release.

### Changed

- Migrated the toolchain to Vite+ (`vp`): a single `vite.config.ts` now
  holds the `test`, `pack`, `fmt`, and `lint` blocks (the separate
  `vitest.config.ts` is parked as `__vitest.config.ts` and
  `tsdown.config.ts` was removed). Canonical commands are `vp test`,
  `vp check`, and `vp pack`.
- Coverage comments are now stripped in **every** mode, taking precedence
  over legal (`/*!`, `@license`) and JSDoc (`/**`) preservation and over the
  `@preserve` marker — they are tool directives, not documentation.
- Updated the CI and publish workflows to the Vite+ setup
  (`voidzero-dev/setup-vp`, Node 26, `vp check`/`vp test`/`vp pack`); CI now
  also triggers on `vite.config.ts` changes.
- Moved the test suite from `src/` to `test/` (`test/index.test.ts`,
  `test/fixtures/performanceNow.ts`) and updated dependencies.

### Fixed

- The npm tarball no longer leaks non-package files (`TMP/` harness output,
  `.vite-hooks/`, `src/`, configs): contents are now defined by the `files`
  allowlist in `package.json`, kept in sync with `.npmignore` (whose stale
  `*.mts` entries were replaced with the current config names).
- Functional annotations (`@__PURE__`, `#__PURE__`, `@__NO_SIDE_EFFECTS__`)
  and `sourceMappingURL` references are no longer stripped in the keep
  modes; they are preserved everywhere except `none` mode.
- Line-comment matching no longer truncates string literals containing
  `//` after a quote or colon — `"https://…"`, `"ftp://…"`, and
  protocol-relative `"//cdn/…"` URLs survive intact.
- Unterminated block comments (`/*` without `*/`) no longer cause
  quadratic rescanning (a 320 KB pathological input took ~1.5 s, now
  ~1 ms); they are treated as running to EOF.
- The `node_modules` skip now matches path segments instead of substrings,
  so files like `src/node_modules_utils.ts` are processed again.
- `package.json` `exports` now carry per-condition `types` (`.d.mts` for
  ESM, `.d.cts` for CJS), maintained manually via `exports: false` in the
  pack config so builds do not rewrite them.
- Made the performance assertion best-of-20 instead of a single-shot
  timing, which spiked under load.

## [0.0.10] - 2026-03-26

### Fixed

- tsdown build compatibility fix (see
  https://github.com/rolldown/tsdown/discussions/841#discussioncomment-16326288).

### Changed

- Removed the badges workflow, updated dependencies, README, and JSDoc.

## [0.0.9] - 2026-01-28

### Added

- `//! …` comments are now treated as legal comments and kept in
  `keep-legal` / `keep-jsdoc` modes.

### Changed

- Updated dependencies, README, and JSDoc.

## [0.0.8] - 2026-01-28

### Added

- Comments starting with `/*!` are now treated as legal comments and kept
  in `keep-legal` mode.
- Proper JSDoc for the plugin factory and its configuration.
- A small performance benchmark assertion in the test suite.
- README examples for Rolldown/tsdown usage.

### Changed

- A series of micro-optimizations roughly doubling transform performance.
- Bundling switched from Vite to tsdown.

## [0.0.7] - 2026-01-26

First tagged release.

### Added

- Vite plugin that strips comments during production builds via a `transform`
  hook, with `"none"`, `"keep-legal"`, and `"keep-jsdoc"` modes, an `enforce`
  (`pre`/`post`) option, and `apply: "build"` restriction.
- Only `.ts/.tsx/.js/.jsx` modules are processed; the plugin intentionally
  generates no sourcemap.
- URLs (`https://…`) inside code are retained (fix for #1/#2).

### Changed

- Removed the old `istanbul` option in favor of the generic modes.

[Unreleased]: https://github.com/thednp/vite-plugin-strip-comments/compare/0.1.0...HEAD
[0.1.0]: https://github.com/thednp/vite-plugin-strip-comments/compare/0.0.10...0.1.0
[0.0.10]: https://github.com/thednp/vite-plugin-strip-comments/compare/0.0.9...0.0.10
[0.0.9]: https://github.com/thednp/vite-plugin-strip-comments/compare/0.0.8...0.0.9
[0.0.8]: https://github.com/thednp/vite-plugin-strip-comments/compare/0.0.7...0.0.8
[0.0.7]: https://github.com/thednp/vite-plugin-strip-comments/releases/tag/0.0.7
