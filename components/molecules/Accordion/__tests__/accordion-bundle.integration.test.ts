import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

describe("Accordion production UI bundle", () => {
  it("exposes the manager without creating an instance and supports explicit registration", () => {
    const root = mkdtempSync(join(tmpdir(), "accordion-bundle-"));
    try {
      for (const relative of [
        "scripts/filters/ui-bundler.js",
        "components/molecules/Accordion/accordion.ui.ts",
        "components/molecules/Accordion/type.d.ts",
        "tsconfig.json",
      ]) {
        const target = join(root, relative);
        mkdirSync(dirname(target), { recursive: true });
        cpSync(resolve(relative), target);
      }
      symlinkSync(resolve("node_modules"), join(root, "node_modules"), "dir");
      const bundler = join(root, "scripts/filters/ui-bundler.js");
      const hexoLog = createRequire(import.meta.url).resolve("hexo-log");
      const hexoModules = dirname(dirname(dirname(hexoLog)));
      execFileSync(process.execPath, ["-e", "require(process.argv[1])()", bundler], {
        encoding: "utf8",
        env: {
          ...process.env,
          NODE_PATH: [hexoModules, process.env.NODE_PATH].filter(Boolean).join(delimiter),
        },
      });
      const bundle = readFileSync(join(root, "source/js/ui.js"), "utf8");
      const browserWindow: { AccordionManager?: typeof window.AccordionManager } = {};
      document.body.innerHTML = `
        <div data-component="accordion" id="accordion-bundle-fixture">
          <div data-accordion-item>
            <button type="button" aria-expanded="false" aria-controls="bundle-panel">Question</button>
            <div id="bundle-panel" data-accordion-panel hidden>Answer</div>
          </div>
        </div>`;
      runInNewContext(bundle, {
        window: browserWindow,
        document,
        Element,
        HTMLElement,
        HTMLButtonElement,
        console,
      });

      const element = document.getElementById("accordion-bundle-fixture")!;
      expect(browserWindow.AccordionManager).toBeTypeOf("function");
      expect(element).toHaveAttribute("data-component", "accordion");
      const manager = new browserWindow.AccordionManager!(element);
      const button = element.querySelector("button")!;
      button.click();
      expect(button).toHaveAttribute("aria-expanded", "true");
      expect(document.getElementById("bundle-panel")).not.toHaveAttribute("hidden");
      manager.destroy();
      expect(element).toHaveAttribute("data-component", "accordion");
    } finally {
      document.body.innerHTML = "";
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("writes the UI bundle when Hexo runs the before_generate hook", () => {
    const root = mkdtempSync(join(tmpdir(), "accordion-bundle-registration-"));
    try {
      for (const relative of [
        "scripts/filters/ui-bundler.js",
        "components/molecules/Accordion/accordion.ui.ts",
        "tsconfig.json",
      ]) {
        const target = join(root, relative);
        mkdirSync(dirname(target), { recursive: true });
        cpSync(resolve(relative), target);
      }
      symlinkSync(resolve("node_modules"), join(root, "node_modules"), "dir");
      const bundler = join(root, "scripts/filters/ui-bundler.js");
      const hexoLog = createRequire(import.meta.url).resolve("hexo-log");
      const hexoModules = dirname(dirname(dirname(hexoLog)));
      const program = `
        const fs = require("node:fs");
        let beforeGenerate;
        global.hexo = {
          extend: { filter: { register(name, fn) { if (name === "before_generate") beforeGenerate = fn; } } },
        };
        require(process.argv[1]);
        if (!beforeGenerate) throw new Error("UI bundle hook was not registered");
        Promise.resolve(beforeGenerate.call(global.hexo)).then(() => {
          process.stdout.write(fs.readFileSync(process.argv[2], "utf8"));
        }).catch(error => { console.error(error); process.exitCode = 1; });
      `;
      const output = execFileSync(
        process.execPath,
        ["-e", program, bundler, join(root, "source/js/ui.js")],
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
      expect(output).toContain("window.AccordionManager");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
