import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const BUILD_TIMEOUT_MS = 120_000;
const BROWSER_TIMEOUT_MS = 20_000;
const themeRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const require = createRequire(import.meta.url);
const options = process.argv.slice(2);
const rootOption = options.indexOf("--hexo-root");
if (options.length && (rootOption !== 0 || options.length !== 2)) {
  throw new Error("Usage: node no-js-check.mjs [--hexo-root <site>]");
}
const hexoRoot =
  rootOption === 0
    ? resolve(options[1])
    : dirname(dirname(dirname(require.resolve("hexo/package.json"))));
const hexoBin = join(hexoRoot, "node_modules", "hexo", "bin", "hexo");
const fixturePath = join(
  themeRoot,
  "components/molecules/Accordion/__tests__/fixtures/no-js-layout.tsx.fixture",
);
const filesToCopy = [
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
const contentTypes = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "application/javascript",
};
let workspace;
let server;
let browser;
let build;
let cleanupPromise;

async function stopBuild() {
  if (!build?.pid || build.exitCode !== null || build.signalCode !== null) return;
  const exited = new Promise((done) => build.once("close", done));
  const signal = (name) => {
    try {
      if (process.platform === "win32") build.kill(name);
      else process.kill(-build.pid, name);
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
  };
  signal("SIGTERM");
  await Promise.race([exited, delay(3_000)]);
  if (build.exitCode === null && build.signalCode === null) {
    signal("SIGKILL");
    await exited;
  }
}

function cleanup() {
  cleanupPromise ??= (async () => {
    await stopBuild();
    if (browser) await browser.close();
    if (server?.listening) await new Promise((done) => server.close(done));
    if (workspace) await rm(workspace, { recursive: true, force: true });
  })();
  return cleanupPromise;
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    cleanup().finally(() => process.exit(signal === "SIGINT" ? 130 : 143));
  });
}

async function prepareSite() {
  workspace = await mkdtemp(join(tmpdir(), "accordion-hexo-"));
  const theme = join(workspace, "themes", "carpediem");
  await mkdir(theme, { recursive: true });
  await mkdir(join(workspace, "source"), { recursive: true });
  for (const entry of filesToCopy) {
    await cp(join(themeRoot, entry), join(theme, entry), {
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
  await mkdir(join(theme, "source", "js"), { recursive: true });
  await writeFile(join(theme, "source", "js", "prepair.js"), "");
  await cp(fixturePath, join(theme, "layout", "index.tsx"));
  await symlink(join(themeRoot, "node_modules"), join(theme, "node_modules"), "dir");
  await symlink(join(hexoRoot, "node_modules"), join(workspace, "node_modules"), "dir");
  await writeFile(
    join(workspace, "package.json"),
    JSON.stringify({
      name: "accordion-fixture",
      version: "1.0.0",
      private: true,
      hexo: { version: "8.1.1" },
      dependencies: { hexo: "*", "hexo-generator-index": "*" },
    }),
  );
  await writeFile(
    join(workspace, "_config.yml"),
    "title: Accordion fixture\nurl: http://localhost\nroot: /\nper_page: 0\ntheme: carpediem\n",
  );
}

async function generate() {
  let output = "";
  build = spawn(process.execPath, [hexoBin, "generate", "--cwd", workspace], {
    detached: process.platform !== "win32",
    stdio: ["ignore", "pipe", "pipe"],
  });
  build.stdout.on("data", (chunk) => {
    output += chunk;
  });
  build.stderr.on("data", (chunk) => {
    output += chunk;
  });
  const result = await new Promise((done, reject) => {
    const timer = setTimeout(() => {
      build.kill("SIGTERM");
      reject(new Error(`Hexo build timed out after ${BUILD_TIMEOUT_MS} ms\n${output}`));
    }, BUILD_TIMEOUT_MS);
    build.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    build.once("close", (code) => {
      clearTimeout(timer);
      done(code);
    });
  });
  if (result !== 0) throw new Error(`Hexo generate exited ${result}\n${output}`);
  return output;
}

async function serve() {
  const publicRoot = join(workspace, "public");
  server = createServer(async (request, response) => {
    try {
      const pathname = new URL(request.url, "http://localhost").pathname;
      const file = resolve(publicRoot, `.${pathname === "/" ? "/index.html" : pathname}`);
      if (!file.startsWith(`${publicRoot}${sep}`)) throw new Error("Invalid path");
      const body = await readFile(file);
      response.writeHead(200, {
        "Content-Type": contentTypes[extname(file)] ?? "application/octet-stream",
      });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end();
    }
  });
  await new Promise((done, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", done);
  });
  return `http://127.0.0.1:${server.address().port}`;
}

async function getState(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("#interaction button")].map((button) => {
      const panel = document.getElementById(button.getAttribute("aria-controls"));
      return {
        expanded: button.getAttribute("aria-expanded"),
        connected: Boolean(panel),
        visible: Boolean(
          panel && !panel.hidden && getComputedStyle(panel).display !== "none",
        ),
      };
    }),
  );
}

async function verifyCondition(origin, name, options) {
  const context = await browser.newContext({
    javaScriptEnabled: options.javaScriptEnabled,
  });
  try {
    const page = await context.newPage();
    let failedBundleRequest = false;
    let loadedBundle = false;
    let loadedCss = false;
    const responses = [];
    page.on("requestfailed", (request) => {
      if (new URL(request.url()).pathname === "/js/ui.js") failedBundleRequest = true;
    });
    page.on("response", (response) => {
      const pathname = new URL(response.url()).pathname;
      responses.push(`${response.status()} ${pathname}`);
      if (pathname === "/js/ui.js" && response.ok()) loadedBundle = true;
      if (pathname === "/css/index.css" && response.ok()) loadedCss = true;
    });
    if (options.blockBundle)
      await page.route("**/js/ui.js", (route) => route.abort("failed"));
    await page.goto(origin, { waitUntil: "load" });
    assert.equal(
      loadedCss,
      true,
      `compiled CSS was not loaded; responses: ${responses.join(", ")}; page: ${(await page.content()).slice(0, 1500)}`,
    );
    const headerStyle = await page
      .getByRole("button", { name: "Closed question" })
      .evaluate((button) => ({
        display: getComputedStyle(button).display,
        markup: button.outerHTML,
      }));
    assert.equal(
      headerStyle.display,
      "flex",
      `Accordion header styles were not applied: ${headerStyle.markup}`,
    );
    for (const variant of ["outlined", "filled"]) {
      const styles = await page.locator(`#static-${variant} button`).evaluateAll(
        (buttons, selectedVariant) =>
          buttons.map((button) => {
            const item = button.parentElement;
            const style = getComputedStyle(
              selectedVariant === "outlined" ? item : button,
            );
            return {
              top: Number.parseFloat(style.borderTopLeftRadius),
              bottom: Number.parseFloat(style.borderBottomLeftRadius),
              inlineStyle: item.getAttribute("style"),
            };
          }),
        variant,
      );
      assert.equal(styles.length, 3);
      for (const [index, style] of styles.entries()) {
        assert.equal(style.top > 0, index === 0, `${name} ${variant} top radius`);
        assert.equal(style.bottom > 0, index === 2, `${name} ${variant} bottom radius`);
        assert.equal(
          style.inlineStyle,
          null,
          `${name} ${variant} inline position styles`,
        );
      }
    }
    const filledHeader = page
      .locator("#static-filled")
      .getByRole("button", { name: "Group second" });
    const filledPanelId = await filledHeader.getAttribute("aria-controls");
    const filledPanel = page.locator(`[id="${filledPanelId}"]`);
    assert.equal(await filledHeader.getAttribute("aria-expanded"), "true");
    assert.equal(await filledPanel.isVisible(), true);
    assert.notEqual(
      await filledPanel.evaluate((element) => getComputedStyle(element).backgroundColor),
      "rgba(0, 0, 0, 0)",
      `${name}: filled panel background missing`,
    );
    const before = [
      { expanded: "false", connected: true, visible: false },
      { expanded: "true", connected: true, visible: true },
    ];
    assert.deepEqual(await getState(page), before);
    if (options.blockBundle)
      assert.equal(failedBundleRequest, true, "bundle request did not fail");
    if (options.interactive) {
      assert.equal(loadedBundle, true, "production bundle was not loaded");
      await page.waitForFunction(
        () => document.documentElement.dataset.accordionInitialized === "true",
      );
    }
    const initialized =
      (await page.locator("html").getAttribute("data-accordion-initialized")) === "true";
    assert.equal(
      initialized,
      Boolean(options.interactive),
      "unexpected manager initialization",
    );
    await page.getByRole("button", { name: "Closed question" }).click();
    const after = await getState(page);
    if (options.interactive) {
      assert.deepEqual(after[0], { expanded: "true", connected: true, visible: true });
      assert.deepEqual(after[1], before[1]);
    } else {
      assert.deepEqual(after, before);
    }
    console.log(
      `PASS chromium ${name}: css=${loadedCss} bundleLoaded=${loadedBundle} bundleFailed=${failedBundleRequest} initialized=${initialized}`,
    );
  } finally {
    await context.close();
  }
}

try {
  await prepareSite();
  const buildOutput = await generate();
  try {
    await readFile(join(workspace, "public", "css", "index.css"));
    await readFile(join(workspace, "public", "index.html"));
    await readFile(join(workspace, "public", "js", "ui.js"));
  } catch (error) {
    throw new Error(
      `Hexo did not generate the expected page or CSS: ${error.message}\n${buildOutput}`,
    );
  }
  const origin = await serve();
  browser = await chromium.launch({ timeout: BROWSER_TIMEOUT_MS });
  for (const [name, options] of [
    ["javascript-disabled", { javaScriptEnabled: false }],
    ["bundle-blocked", { javaScriptEnabled: true, blockBundle: true }],
    ["normal", { javaScriptEnabled: true, interactive: true }],
  ])
    await verifyCondition(origin, name, options);
} catch (error) {
  console.error(error.message);
  if (workspace && error.message.includes("header styles")) {
    const cachePath = join(workspace, "themes/carpediem/source/.cache/css-modules.json");
    try {
      const cache = JSON.parse(await readFile(cachePath, "utf8"));
      console.error(
        "Accordion CSS cache entries:",
        Object.entries(cache).filter(([key]) => key.includes("Accordion")),
      );
    } catch (cacheError) {
      console.error("CSS cache unavailable:", cacheError.message);
    }
  }
  process.exitCode = 1;
} finally {
  await cleanup();
}
