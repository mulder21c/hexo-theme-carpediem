// @vitest-environment node
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

const themeRoot = resolve(".");
const hexoRoot = dirname(dirname(dirname(require.resolve("hexo/package.json"))));
const hexoBin = join(hexoRoot, "node_modules/hexo/bin/hexo");
const parts = [
  "components",
  "layout",
  "scripts",
  "source",
  "languages",
  "_config.yml",
  "package.json",
  "tsconfig.json",
  "global.d.ts",
];
const valid = `<Accordion.Item><Accordion.Header>Question</Accordion.Header><Accordion.Panel>Answer</Accordion.Panel></Accordion.Item>`;
const cases = [
  ["valid", valid, undefined],
  [
    "missing panel",
    `<Accordion.Item><Accordion.Header>Question</Accordion.Header></Accordion.Item>`,
    "Accordion Item",
  ],
  [
    "multiple defaults",
    `<Accordion.Group><Accordion.Item defaultOpen><Accordion.Header>A</Accordion.Header><Accordion.Panel /></Accordion.Item><Accordion.Item defaultOpen><Accordion.Header>B</Accordion.Header><Accordion.Panel /></Accordion.Item></Accordion.Group>`,
    "Accordion Group",
  ],
  [
    "empty id",
    `<Accordion.Item><Accordion.Header>Question</Accordion.Header><Accordion.Panel id="" /></Accordion.Item>`,
    "Accordion Panel",
  ],
] as const;

describe("Accordion Hexo build", () => {
  it.each(cases)(
    "generates the %s case with the correct exit status (bail on render errors)",
    (_name, children, diagnostic) => {
      const workspace = mkdtempSync(join(tmpdir(), "accordion-build-"));
      try {
        const theme = join(workspace, "themes/carpediem");
        mkdirSync(theme, { recursive: true });
        mkdirSync(join(workspace, "source"), { recursive: true });
        for (const part of parts) {
          cpSync(join(themeRoot, part), join(theme, part), {
            recursive: true,
            filter: (source) => {
              const relative = source.slice(themeRoot.length + 1);
              return (
                !relative.split(sep).includes("__tests__") &&
                !relative.split(sep).includes(".cache") &&
                relative !== join("source", "js", "ui.js")
              );
            },
          });
        }
        mkdirSync(join(theme, "source/js"), { recursive: true });
        writeFileSync(join(theme, "source/js/prepair.js"), "");
        writeFileSync(
          join(theme, "layout/index.tsx"),
          `import Accordion from "../components/molecules/Accordion";\nexport default function Fixture() { return <html><body><Accordion>${children}</Accordion></body></html>; }\n`,
        );
        symlinkSync(join(themeRoot, "node_modules"), join(theme, "node_modules"), "dir");
        symlinkSync(
          join(hexoRoot, "node_modules"),
          join(workspace, "node_modules"),
          "dir",
        );
        writeFileSync(
          join(workspace, "package.json"),
          JSON.stringify({
            name: "accordion-fixture",
            version: "1.0.0",
            hexo: { version: "8.1.1" },
            dependencies: { hexo: "*", "hexo-generator-index": "*" },
          }),
        );
        writeFileSync(
          join(workspace, "_config.yml"),
          "title: Accordion fixture\nurl: http://localhost\nroot: /\nper_page: 0\ntheme: carpediem\n",
        );
        let code = 0;
        let output = "";
        try {
          output = execFileSync(
            process.execPath,
            [hexoBin, "generate", "--cwd", workspace, ...(diagnostic ? ["--bail"] : [])],
            { encoding: "utf8", timeout: 120_000, stdio: "pipe" },
          );
        } catch (error) {
          const failure = error as {
            status: number | null;
            stdout?: string;
            stderr?: string;
            message: string;
          };
          if (typeof failure.status !== "number") throw error;
          code = failure.status;
          output = `${failure.stdout ?? ""}\n${failure.stderr ?? ""}`;
        }
        if (diagnostic) {
          if (code === 0 && existsSync(join(workspace, "public/index.html"))) {
            output += `\nGenerated HTML: ${readFileSync(join(workspace, "public/index.html"), "utf8").slice(0, 1500)}`;
          }
          expect(output).toContain(diagnostic);
          expect(code).not.toBe(0);
        } else {
          expect(code, output).toBe(0);
          expect(existsSync(join(workspace, "public/index.html"))).toBe(true);
          expect(readFileSync(join(workspace, "public/index.html"), "utf8")).toContain(
            "Answer",
          );
        }
      } finally {
        rmSync(workspace, { recursive: true, force: true });
      }
    },
    120_000,
  );
});
