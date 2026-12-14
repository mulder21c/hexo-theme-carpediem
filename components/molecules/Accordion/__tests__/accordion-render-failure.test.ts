// @vitest-environment node
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Hexo renderer configuration errors", () => {
  it("propagates an Accordion configuration error to the caller", () => {
    const renderer = resolve("scripts/renderers/tsx-renderer.js");
    const fixture = resolve(
      "components/molecules/Accordion/__tests__/fixtures/invalid-accordion.fixture.tsx",
    );
    const program = `
      const fs = require('node:fs');
      const render = require(process.argv[1]);
      render({ path: process.argv[2], text: fs.readFileSync(process.argv[2], 'utf8') }, { site: {} });
    `;
    const result = spawnSync(process.execPath, ["-e", program, renderer, fixture], {
      encoding: "utf8",
    });
    expect(result.stderr).toContain("AccordionConfigurationError: Accordion Item");
    expect(result.status).not.toBe(0);
  });
});
