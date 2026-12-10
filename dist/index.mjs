// src/index.ts
const StripCommentsDefaultConfig = {
	type: "keep-legal",
	enforce: "pre"
};
const LEGAL_REGEX = /\/\*!\s*|\/\/!\s*|@(?:legal|license|copyright)\b/;
const COMMENT_REGEX = /\/\*[\s\S]*?(?:\*\/|(?![\s\S]))|(?<!["'`/:])\/\/.*(?=\n)?/gm;
const FUNCTIONAL_REGEX = /@__PURE__|#__PURE__|@__NO_SIDE_EFFECTS__|sourceMappingURL\s*=/;
const COVERAGE_REGEX = /\b(?:istanbul|c8|v8|nyc|node:coverage)\s+ignore\b|__coverage__|\bcov_[a-z0-9_]+\b/i;
const shouldStrip = (comment, type) => {
	if (type === "none") return true;
	// they are stripped in every mode (even with `@preserve`, `/*!` or `/**`).
	if (COVERAGE_REGEX.test(comment)) return true;
	if (FUNCTIONAL_REGEX.test(comment)) return false;
	switch (type) {
		case "coverage": return false;
		case "keep-jsdoc": return !comment.startsWith("/**") && !LEGAL_REGEX.test(comment);
		case "keep-legal": return !LEGAL_REGEX.test(comment);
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
const stripComments = (config = {}) => {
	const cfg = {
		type: [
			"none",
			"keep-legal",
			"keep-jsdoc",
			"coverage"
		].find((x) => x === config.type) ?? StripCommentsDefaultConfig.type,
		enforce: ["pre", "post"].find((x) => x === config.enforce) ?? StripCommentsDefaultConfig.enforce
	};
	return {
		name: "vite-plugin-strip-comments",
		enforce: cfg.enforce,
		apply: "build",
		transform(code, id) {
			if (!id || /(?:^|[/\\])node_modules[/\\]/.test(id) || !/\.([jt]sx?)$/.test(id) || id === "\0rolldown/runtime.js") return {
				code,
				map: null
			};
			return {
				code: code.replace(COMMENT_REGEX, (comment) => shouldStrip(comment, cfg.type) ? "" : comment),
				map: null
			};
		},
		renderChunk(code) {
			if (cfg.type !== "coverage") return null;
			return {
				code: code.replace(COMMENT_REGEX, (comment) => COVERAGE_REGEX.test(comment) ? comment.replace(/[^\r\n]/g, " ") : comment),
				map: null
			};
		}
	};
};
export { stripComments as default };

//# sourceMappingURL=index.mjs.map