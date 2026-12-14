import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, firefox, webkit } from "playwright";

const HOST = "127.0.0.1";
const STARTUP_TIMEOUT_MS = 60_000;
const POLL_INTERVAL_MS = 250;
const BROWSER_TIMEOUT_MS = 20_000;
const ENGINES = { chromium, firefox, webkit };
const STORY_PATH = "/iframe.html";
const FIXTURE_PATH =
  "/components/molecules/Accordion/__tests__/fixtures/browser.fixture.tsx";

let server;
let serverStartError;
const browsers = new Set();
let cleanupPromise;
let firefoxHome;

async function reservePort() {
  const listener = createServer();
  await new Promise((resolveListen, reject) => {
    listener.once("error", reject);
    listener.listen(0, HOST, resolveListen);
  });
  const address = listener.address();
  assert.ok(address && typeof address !== "string");
  await new Promise((resolveClose, reject) => {
    listener.close((error) => (error ? reject(error) : resolveClose()));
  });
  return address.port;
}

async function stopServer() {
  if (!server?.pid || server.exitCode !== null || server.signalCode !== null) return;
  const exited = new Promise((resolveExit) => server.once("exit", resolveExit));
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch (error) {
    if (error.code !== "ESRCH") throw error;
  }
  await Promise.race([exited, delay(3_000)]);
  if (server.exitCode === null && server.signalCode === null) {
    try {
      process.kill(-server.pid, "SIGKILL");
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
    await exited;
  }
}

function cleanup() {
  cleanupPromise ??= (async () => {
    await Promise.allSettled([...browsers].map((browser) => browser.close()));
    await stopServer();
    if (firefoxHome) await rm(firefoxHome, { recursive: true, force: true });
  })();
  return cleanupPromise;
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    cleanup().finally(() => process.exit(signal === "SIGINT" ? 130 : 143));
  });
}

async function waitForServer(url) {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (serverStartError) throw serverStartError;
    if (server.exitCode !== null || server.signalCode !== null) {
      throw new Error(
        `Storybook exited before becoming ready (${server.exitCode ?? server.signalCode})`,
      );
    }
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) return;
    } catch {
      // The server may not have opened its port yet.
    }
    await delay(POLL_INTERVAL_MS);
  }
  throw new Error("Storybook did not become ready within 60 seconds");
}

async function verify(name, browserType, url) {
  const env =
    firefoxHome && name === "firefox"
      ? { ...process.env, CFFIXED_USER_HOME: firefoxHome }
      : process.env;
  const browser = await browserType.launch({ timeout: BROWSER_TIMEOUT_MS, env });
  browsers.add(browser);
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "load" });
    await page.evaluate(async (fixturePath) => {
      const fixture = await import(fixturePath);
      fixture.mountFixture("print");
    }, FIXTURE_PATH);
    await page.getByRole("button", { name: "Default closed" }).waitFor();
    await page.waitForFunction(
      () => !document.querySelector('[data-component="accordion"]'),
    );
    const buttons = page.locator("button");
    const before = await buttons.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("aria-expanded")),
    );
    assert.equal(await page.getByText("PRINT DEFAULT CLOSED").isVisible(), false);
    await page.emulateMedia({ media: "print" });
    for (const text of [
      "PRINT DEFAULT CLOSED",
      "PRINT DEFAULT OPEN",
      "PRINT REPLACEMENT CLOSED",
      "PRINT REPLACEMENT OPEN",
      "PRINT HEADER ICON HIDDEN",
      "PRINT COMMON ICON HIDDEN",
    ]) {
      assert.equal(
        await page.getByText(text, { exact: true }).isVisible(),
        true,
        `${name}: ${text} not shown in print`,
      );
    }
    for (const text of ["AUTHOR HIDDEN CONTENT", "AUTHOR HIDDEN PANEL"]) {
      assert.equal(
        await page.getByText(text, { exact: true }).isVisible(),
        false,
        `${name}: ${text} was shown`,
      );
    }
    for (const title of [
      "Default closed",
      "Default open",
      "Replacement closed",
      "Replacement open",
    ]) {
      const icon = page.getByRole("button", { name: title }).locator("svg");
      assert.equal(await icon.count(), 1, `${name}: ${title} icon missing`);
      const direction = await icon.evaluate((element) => {
        const transform = getComputedStyle(element).transform;
        return transform === "none" ? 1 : new DOMMatrixReadOnly(transform).a;
      });
      assert.ok(
        Math.abs(direction + 1) < 0.01,
        `${name}: ${title} icon is not open in print: ${direction}`,
      );
    }
    for (const title of ["Header icon hidden", "Common icon hidden"]) {
      assert.equal(
        await page.getByRole("button", { name: title }).locator("svg").count(),
        0,
        `${name}: ${title} icon is visible`,
      );
    }
    if (name === "chromium") {
      const pdfPath = resolve("/private/tmp/accordion-print-check.pdf");
      await page.pdf({ path: pdfPath, printBackground: true });
      if (process.platform !== "darwin") {
        console.log(
          `UNVERIFIED ${name} PDF content: PDFKit is unavailable on this platform; ${pdfPath}`,
        );
      } else {
        const inspected = spawnSync(
          "swift",
          [
            resolve("components/molecules/Accordion/__tests__/pdf-inspect.swift"),
            pdfPath,
            "/private/tmp/accordion-print-page",
          ],
          { encoding: "utf8", timeout: 120_000 },
        );
        if (inspected.status !== 0)
          throw new Error(
            `PDF inspection failed: ${inspected.stderr || inspected.error?.message}`,
          );
        for (const text of [
          "PRINT DEFAULT CLOSED",
          "PRINT DEFAULT OPEN",
          "PRINT REPLACEMENT CLOSED",
          "PRINT REPLACEMENT OPEN",
          "PRINT HEADER ICON HIDDEN",
          "PRINT COMMON ICON HIDDEN",
        ]) {
          assert.ok(inspected.stdout.includes(text), `PDF missing ${text}`);
        }
        for (const text of [
          "AUTHOR HIDDEN CONTENT",
          "AUTHOR HIDDEN PANEL",
          "No Preview",
        ]) {
          assert.ok(!inspected.stdout.includes(text), `PDF contains ${text}`);
        }
        console.log(
          `PASS ${name} PDF text; visual inspection required: /private/tmp/accordion-print-page-1.png`,
        );
      }
    }
    await page.emulateMedia({ media: "screen" });
    assert.deepEqual(
      await buttons.evaluateAll((elements) =>
        elements.map((element) => element.getAttribute("aria-expanded")),
      ),
      before,
    );
    assert.equal(await page.getByText("PRINT DEFAULT CLOSED").isVisible(), false);
    console.log(`PASS ${name} print CSS and unchanged screen state`);
    await context.close();
  } finally {
    await browser.close();
    browsers.delete(browser);
  }
}

try {
  if (process.platform === "darwin" && !process.env.CFFIXED_USER_HOME) {
    firefoxHome = await mkdtemp(join(tmpdir(), "carpediem-firefox-"));
    await mkdir(join(firefoxHome, "Library", "Application Support"), { recursive: true });
    await mkdir(join(firefoxHome, "Downloads"));
    await mkdir(join(firefoxHome, "Documents"));
    await mkdir(join(firefoxHome, "Desktop"));
  }
  const port = await reservePort();
  server = spawn(
    resolve("node_modules/.bin/storybook"),
    ["dev", "--ci", "--no-open", "--exact-port", "--host", HOST, "--port", String(port)],
    { detached: true, stdio: "ignore" },
  );
  server.once("error", (error) => {
    serverStartError = error;
  });
  const origin = `http://${HOST}:${port}`;
  await waitForServer(`${origin}/iframe.html`);
  let failed = false;
  for (const [name, engine] of Object.entries(ENGINES)) {
    try {
      await verify(name, engine, `${origin}${STORY_PATH}`);
    } catch (error) {
      failed = true;
      console.error(`FAIL ${name}: ${error.message}`);
    }
  }
  if (failed) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await cleanup();
}
