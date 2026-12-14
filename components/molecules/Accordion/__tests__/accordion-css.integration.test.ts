import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Accordion CSS Modules in a clean Hexo build", () => {
  it("writes a token map that matches compiled CSS when the theme is loaded through a symlink", () => {
    const root = mkdtempSync(join(tmpdir(), "accordion-css-"));
    try {
      for (const relative of [
        "scripts/renderers/scss-renderer.js",
        "scripts/renderers/css-modules-cache.js",
        "source/css",
        "components/molecules/Accordion/index.module.scss",
      ]) {
        const target = join(root, relative);
        mkdirSync(dirname(target), { recursive: true });
        cpSync(resolve(relative), target, { recursive: true });
      }
      symlinkSync(resolve("node_modules"), join(root, "node_modules"), "dir");
      const alias = join(root, "theme-link");
      symlinkSync(root, alias, "dir");
      const renderer = join(alias, "scripts/renderers/scss-renderer.js");
      const cssEntry = join(root, "source/css/index.scss");
      const cssModule = join(root, "components/molecules/Accordion/index.module.scss");
      const hexoLog = createRequire(import.meta.url).resolve("hexo-log");
      const hexoModules = dirname(dirname(dirname(hexoLog)));
      const program = `
        const fs = require("node:fs");
        const render = require(process.argv[1]);
        render({ path: fs.realpathSync(process.argv[4]) }).then((css) => {
          const cache = require(process.argv[2]);
          const tokens = cache.getCssModulesTokens(require("node:fs").realpathSync(process.argv[3]));
          const header = tokens.accordion__header;
          if (!header || !css.includes("." + header)) {
            throw new Error("Compiled CSS and Accordion header token do not match");
          }
          process.stdout.write("CSS_MODULE_READY\\n");
        }).catch(error => { console.error(error); process.exitCode = 1; });
      `;
      const output = execFileSync(
        process.execPath,
        [
          "-e",
          program,
          renderer,
          join(root, "scripts/renderers/css-modules-cache.js"),
          cssModule,
          cssEntry,
        ],
        {
          encoding: "utf8",
          env: {
            ...process.env,
            NODE_PATH: [hexoModules, process.env.NODE_PATH]
              .filter(Boolean)
              .join(delimiter),
          },
        },
      );
      expect(output).toContain("CSS_MODULE_READY");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
