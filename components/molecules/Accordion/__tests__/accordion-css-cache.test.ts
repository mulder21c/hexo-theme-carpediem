import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

describe("CSS Modules cache paths", () => {
  it("shares tokens between a normalized file path and the same path with a dot segment", () => {
    const root = mkdtempSync(join(tmpdir(), "accordion-css-path-"));
    try {
      const cachePath = join(root, "scripts/renderers/css-modules-cache.js");
      mkdirSync(dirname(cachePath), { recursive: true });
      cpSync(resolve("scripts/renderers/css-modules-cache.js"), cachePath);
      mkdirSync(join(root, "node_modules"));
      const hexoLog = createRequire(import.meta.url).resolve("hexo-log");
      symlinkSync(dirname(dirname(hexoLog)), join(root, "node_modules/hexo-log"), "dir");
      const realDir = join(root, "styles");
      mkdirSync(realDir);
      const realFile = join(realDir, "accordion.module.scss");
      writeFileSync(realFile, ".accordion {}\n");
      const cache = createRequire(import.meta.url)(cachePath);
      cache.storeCssModulesMap(`${realDir}${sep}.${sep}accordion.module.scss`, {
        accordion__header: "scoped-header",
      });

      expect(cache.getCssModulesTokens(realFile)).toEqual({
        accordion__header: "scoped-header",
      });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
