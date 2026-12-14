import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { resolve } from "node:path";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const HOST = "127.0.0.1";
const STARTUP_TIMEOUT_MS = 60_000;
const POLL_INTERVAL_MS = 250;
const BROWSER_TIMEOUT_MS = 20_000;
const STORY_PATH = "/iframe.html";
const FIXTURE_PATH =
  "/components/molecules/Accordion/__tests__/fixtures/browser.fixture.tsx";

let server;
let serverStartError;
const browsers = new Set();
let cleanupPromise;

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

try {
  const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  if (process.platform !== "darwin" || !existsSync(chromePath)) {
    console.log("UNVERIFIED Chrome product: installed macOS Chrome not found");
  } else {
    const port = await reservePort();
    server = spawn(
      resolve("node_modules/.bin/storybook"),
      [
        "dev",
        "--ci",
        "--no-open",
        "--exact-port",
        "--host",
        HOST,
        "--port",
        String(port),
      ],
      { detached: true, stdio: "ignore" },
    );
    server.once("error", (error) => {
      serverStartError = error;
    });
    const origin = `http://${HOST}:${port}`;
    await waitForServer(`${origin}/iframe.html`);
    const browser = await chromium.launch({
      executablePath: chromePath,
      timeout: BROWSER_TIMEOUT_MS,
      headless: true,
    });
    browsers.add(browser);
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${origin}${STORY_PATH}`, { waitUntil: "load" });
    await page.evaluate(async (fixturePath) => {
      const fixture = await import(fixturePath);
      fixture.mountFixture("form");
    }, FIXTURE_PATH);
    const header = page.getByRole("button", { name: "Required details" });
    await header.waitFor();
    await page.waitForFunction(
      () => !document.querySelector('[data-component="accordion"]'),
    );
    const field = page.getByLabel("Required value");
    await field.evaluate((element) =>
      element.addEventListener("invalid", () => {
        element.dataset.invalidObserved = "true";
      }),
    );
    await page.getByRole("button", { name: "Submit" }).click();
    assert.equal(
      await field.getAttribute("data-invalid-observed"),
      "true",
      "native invalid event was not delivered",
    );
    assert.equal(
      await header.getAttribute("aria-expanded"),
      "false",
      "validation unexpectedly opened the panel",
    );
    assert.equal(await field.evaluate((element) => element.checkValidity()), false);
    await header.click();
    assert.equal(await header.getAttribute("aria-expanded"), "true");
    assert.equal(await field.isVisible(), true);
    console.log(
      `PASS Chrome product ${browser.version()} headless: native invalid event, no automatic opening, explicit toggle`,
    );
    console.log(
      "UNVERIFIED browser UI find and screen reader: interactive product UI is unavailable in this headless run",
    );
    await context.close();
  }
} catch (error) {
  console.error(`FAIL Chrome product: ${error.message}`);
  process.exitCode = 1;
} finally {
  await cleanup();
}
