// @vitest-environment node
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Hexo TSX renderer with Accordion", () => {
  it("renders the initial open and closed states through the actual renderer", () => {
    const fixture = resolve(
      "components/molecules/Accordion/__tests__/fixtures/accordion.fixture.tsx",
    );
    const renderer = resolve("scripts/renderers/tsx-renderer.js");
    const program = `
      const fs = require("node:fs");
      const render = require(process.argv[1]);
      const fixture = process.argv[2];
      process.stdout.write(render({ path: fixture, text: fs.readFileSync(fixture, "utf8") }, { site: {} }));
    `;
    const html = execFileSync(process.execPath, ["-e", program, renderer, fixture], {
      encoding: "utf8",
    });

    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toMatch(/hidden=""[^>]*><div[^>]*>Closed answer/);
    expect(html).toContain(">Open answer</div>");
  });
});
