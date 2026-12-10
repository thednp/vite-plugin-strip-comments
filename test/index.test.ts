import { describe, expect, it } from "vite-plus/test";
import { performanceNow } from "./fixtures/performanceNow.ts";
import stripComments from "../src/index.ts";

const testSample = `
// sample text
//  sample text 1
 // sample @legal
// @legal sample
console.log("test");
 // @license sample mm

 // @copyright sample mm

 /*! a legal note sample mm */
 //! another kind of legal note sample mm

/* istanbul ignore next @preserve */ some other code
 /* istanbul ignore next */

/* sample comment */ other code
/* @legal sample */
 /* @legal @license */
/* @license sample */

/*
* multi
* line
* comment
* @see https://github.com
*/
requestAnimationFrame(console.log("test"));

const response = await fetch("https://github.com/thednp/vite-plugin-strip-comments");
const ftpResponse = await fetch("ftp://example.com/file");

/**
 * A global namespace for keyboard event keys.
 */
const keyboardEventKeys = {
  Backspace: "Backspace", // 8
  Tab: "Tab", // 9
  Enter: "Enter", // 13
  Shift: "Shift", // 16
  Control: "Control", // 17
  Alt: "Alt", // 18
  Pause: "Pause", // 19
  CapsLock: "CapsLock", // 20
  Escape: "Escape", // 27
  Scape: "Space", // 32
  ArrowLeft: "ArrowLeft", // 37
  ArrowUp: "ArrowUp", // 38
  ArrowRight: "ArrowRight", // 39
  ArrowDown: "ArrowDown", // 40
  Insert: "Insert", // 45
  Delete: "Delete", // 46
  Meta: "Meta", // 91 windows key
  ContextMenu: "ContextMenu", // 93
  ScrollLock: "ScrollLock", // 145
};

if (!window.YT?.Player) {
  const el = document.createElement("script");
  el.src = "//www.youtube.com/iframe_api";
  document.head.appendChild(el);
  await new Promise((resolve) => {}
}
`;

describe("vite-plugin-strip-comments test", () => {
  it("not work without params", () => {
    const plugin = stripComments({ type: "none" });
    // @ts-expect-error - this is for testing purpose
    expect(plugin.transform().code, "no params found").toBeUndefined();
    expect(plugin.transform("// sample comment").code, "no id provided").to.equal(
      "// sample comment",
    );
  });

  it("strip all", () => {
    const plugin = stripComments({ type: "none" });
    const result = plugin.transform(testSample, "some/url.ts");
    expect(result.code, "all comments should be stripped")
      .to.have.length.above(0)
      .and.not.contain("istanbul")
      .and.not.contain("@license")
      .and.not.contain("@legal");
  });

  it("use no config", () => {
    const plugin = stripComments();
    const result = plugin.transform(testSample, "some/url.tsx");

    expect(result.code, "defaults to { type: 'keep-legal' }")
      .to.have.length.above(0)
      .and.not.contain("istanbul");
  });

  it("strip any non-legal or non-jsDoc", () => {
    const plugin = stripComments({ type: "keep-jsdoc" });
    // best-of-20: a single measurement spikes under CI load (see TMP/audit)
    let elapsed = Infinity;
    let result = plugin.transform(testSample, "some/url.js");
    for (let i = 0; i < 20; i++) {
      const startTime = performanceNow();
      result = plugin.transform(testSample, "some/url.js");
      elapsed = Math.min(elapsed, performanceNow() - startTime);
    }

    expect(elapsed, `strip of "some/url.js" took: ${elapsed} ms`).toBeLessThanOrEqual(0.075);

    expect(result.code)
      .to.have.length.above(0)
      .and.contain("@legal")
      .and.contain("@license")
      .and.contain("legal note sample")
      .and.contain("another kind of legal note sample")
      .and.contain("A global namespace for keyboard event keys.")
      .and.not.contain("istanbul");
  });

  it("strip all except legal, also enforce 'post'", () => {
    const plugin = stripComments({ type: "keep-legal", enforce: "post" });
    const result = plugin.transform(testSample, "some/url.js");

    expect(plugin.enforce).to.equal("post");
    expect(result.code)
      .to.have.length.above(0)
      .and.contain("@legal")
      .and.contain("@license")
      .and.contain("legal note sample")
      .and.contain("another kind of legal note sample")
      .and.not.contain("istanbul");
  });

  it("coverage mode strips only coverage comments", () => {
    const coverageSample = `
      // ordinary comment
      /* ordinary block comment */
      /** JSDoc comment */
      /*! @license keep in coverage mode */
      // istanbul ignore next @preserve
      /* istanbul ignore if */
      // istanbul ignore else
      /* istanbul ignore start */ x();
      /* istanbul ignore end */
      /* istanbul ignore file */
      /* ISTANBUL IGNORE NEXT */
      /* c8 ignore next 3 */
      /* c8 ignore start */ y();
      /* c8 ignore stop */
      /* c8 ignore end */
      // v8 ignore next -- some reason
      /* v8 ignore else */
      /* v8 ignore if */
      /* v8 ignore file */
      /* v8 ignore start */ z();
      /* v8 ignore stop */
      /* node:coverage ignore next 2 */
      /* node:coverage ignore start */ w();
      /* node:coverage ignore stop */
      /* nyc ignore next */
      /* generated __coverage__ data */
      /* cov_1abc2def3 instrumentation */
      const keepMe = 1;
    `;
    const plugin = stripComments({ type: "coverage" });
    const result = plugin.transform(coverageSample, "some/url.ts");
    expect(result.code).not.toMatch(
      /istanbul|c8\s+ignore|v8\s+ignore|node:coverage|nyc\s+ignore|__coverage__|\bcov_[a-z0-9_]+\b/i,
    );
    expect(result.code)
      .to.contain("ordinary comment")
      .and.contain("ordinary block comment")
      .and.contain("JSDoc comment")
      .and.contain("@license keep in coverage mode")
      .and.contain("const keepMe = 1;");
  });

  it("coverage comments win over legal/JSDoc in other modes", () => {
    const sample = `
      /** istanbul ignore next */
      /*! c8 ignore next */
      /* @license v8 ignore next */
      /** real JSDoc */
      /* @license real legal */
      const keepMe = 1;
    `;
    for (const type of ["keep-jsdoc", "keep-legal"] as const) {
      const result = stripComments({ type }).transform(sample, "some/url.js");
      expect(result.code, type).not.toMatch(/istanbul|c8\s+ignore|v8\s+ignore/i);
    }
    const jsdoc = stripComments({ type: "keep-jsdoc" }).transform(sample, "some/url.js");
    expect(jsdoc.code).to.contain("real JSDoc").and.contain("const keepMe = 1;");
    const legal = stripComments({ type: "keep-legal" }).transform(sample, "some/url.js");
    expect(legal.code).to.contain("real legal").and.not.contain("real JSDoc");
  });

  it("renderChunk blanks coverage comments in the final chunk only", () => {
    const chunk = [
      "const a = 1; /* istanbul ignore next */",
      "/* c8 ignore start */ const b = 2; // v8 ignore next",
      "/* node:coverage ignore stop */",
      "// ordinary comment",
      "const c = 3;",
    ].join("\n");
    const plugin = stripComments({ type: "coverage" });
    // transform still skips node_modules, renderChunk is the safety net
    expect(plugin.transform(chunk, "node_modules/dep/index.js").code).to.equal(chunk);

    const result = plugin.renderChunk(chunk);
    expect(result?.map).toBeNull();
    expect(result?.code).to.not.toMatch(/istanbul|c8|v8|node:coverage/i);
    expect(result?.code).to.contain("// ordinary comment");
    // blanking preserves length, lines and columns
    expect(result?.code).to.have.lengthOf(chunk.length);
    expect(result?.code?.indexOf("const b")).to.equal(chunk.indexOf("const b"));
    expect(result?.code?.split("\n")).to.have.lengthOf(chunk.split("\n").length);

    expect(stripComments({ type: "keep-legal" }).renderChunk(chunk)).toBeNull();
    expect(stripComments({ type: "none" }).renderChunk(chunk)).toBeNull();
  });

  it("retains URLs", () => {
    const plugin = stripComments({ type: "none" });
    const result = plugin.transform(testSample, "urls.js");
    expect(result.code, "URLs should have been retained").to.contain(
      `const response = await fetch("https://github.com/thednp/vite-plugin-strip-comments");`,
    );
    expect(result.code).to.contain(`el.src = "//www.youtube.com/iframe_api";`);
    expect(result.code).to.contain(`"ftp://example.com/file"`);
  });

  it("preserves functional annotations except in 'none' mode", () => {
    const sample = [
      "const x = /*@__PURE__*/ foo();",
      "const y = /*#__PURE__*/ bar();",
      "/*@__NO_SIDE_EFFECTS__*/ baz();",
      "//# sourceMappingURL=x.js.map",
    ].join("\n");
    for (const type of ["keep-legal", "keep-jsdoc", "coverage"] as const) {
      const result = stripComments({ type }).transform(sample, "some/url.js");
      expect(result.code, type)
        .to.contain("@__PURE__")
        .and.contain("#__PURE__")
        .and.contain("@__NO_SIDE_EFFECTS__")
        .and.contain("sourceMappingURL=x.js.map");
    }
    const stripped = stripComments({ type: "none" }).transform(sample, "some/url.js");
    expect(stripped.code).to.not.contain("__PURE__").and.not.contain("sourceMappingURL");
  });

  it("skips node_modules path segments only", () => {
    const plugin = stripComments({ type: "none" });
    expect(plugin.transform("/* c */ x();", "node_modules/pkg/index.js").code).to.equal(
      "/* c */ x();",
    );
    expect(plugin.transform("/* c */ x();", "src/node_modules_utils.ts").code).to.equal(" x();");
  });

  it("handles unterminated block comments", () => {
    const plugin = stripComments({ type: "none" });
    expect(plugin.transform("x(); /* unterminated", "some/url.js").code).to.equal("x(); ");
    // a terminated multi-line block still ends at its closing delimiter
    expect(plugin.transform("/* a\nb */ x();", "some/url.js").code).to.equal(" x();");
  });
});
