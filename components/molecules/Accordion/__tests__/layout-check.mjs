import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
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
const STORY_PATH =
  "/iframe.html?id=molecules-accordion--long-content-and-images&viewMode=story";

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

async function verifyCase(browser, name, origin, kind, finalOpen) {
  const context = await browser.newContext({ viewport: { width: 800, height: 600 } });
  const page = await context.newPage();
  page.on("pageerror", (error) => console.error(`${name} page error: ${error.message}`));
  let releaseImage;
  let imageRequested;
  const requested = new Promise((done) => {
    imageRequested = done;
  });
  const gate = new Promise((done) => {
    releaseImage = done;
  });
  const svg = await readFile(
    resolve("components/molecules/Accordion/__tests__/fixtures/layout-image.svg"),
  );
  await page.route(/layout-image\.svg(?:\?.*)?$/, async (route) => {
    if (route.request().resourceType() !== "image") {
      await route.continue();
      return;
    }
    imageRequested();
    if (kind === "image") await gate;
    await route.fulfill({ status: 200, contentType: "image/svg+xml", body: svg });
  });
  try {
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    const button = page.getByRole("button", { name: /ALongUnbrokenHeader/ });
    try {
      await button.waitFor({ timeout: 10_000 });
    } catch (error) {
      throw new Error(
        `${error.message}; body: ${(await page.locator("body").innerText()).slice(0, 1000)}`,
      );
    }
    await page.waitForFunction(
      () => !document.querySelector('[data-component="accordion"]'),
    );
    await Promise.race([
      requested,
      new Promise((_, reject) => {
        const timer = setTimeout(
          () => reject(new Error("image request not observed")),
          15_000,
        );
        timer.unref();
      }),
    ]);
    const panelId = await button.getAttribute("aria-controls");
    const panel = page.locator(`[id="${panelId}"]`);
    const content = panel.locator(":scope > div");
    const image = page.getByAltText("Blue landscape");
    if (kind === "viewport") await image.evaluate((element) => element.decode());
    await button.click();
    await page.waitForFunction((id) => !document.getElementById(id).hidden, panelId);
    if (kind === "image") {
      const before = await content.evaluate(
        (element) => element.getBoundingClientRect().height,
      );
      releaseImage();
      await image.evaluate((element) => element.decode());
      const after = await content.evaluate(
        (element) => element.getBoundingClientRect().height,
      );
      assert.ok(
        after > before + 30,
        `${name}: image did not increase content height (${before} -> ${after})`,
      );
      assert.ok(await image.evaluate((element) => element.naturalWidth > 0));
    } else {
      const before = await content.evaluate((element) => ({
        width: element.getBoundingClientRect().width,
        height: element.getBoundingClientRect().height,
      }));
      await page.setViewportSize({ width: 360, height: 600 });
      await page.waitForFunction(() => window.innerWidth === 360);
      const after = await content.evaluate((element) => ({
        width: element.getBoundingClientRect().width,
        height: element.getBoundingClientRect().height,
      }));
      assert.ok(
        after.width < before.width,
        `${name}: actual viewport resize did not affect content width`,
      );
      assert.notEqual(
        after.height,
        before.height,
        `${name}: viewport resize did not change content height`,
      );
    }
    if (!finalOpen) await button.click();
    await page.waitForFunction(
      ({ id, open }) => {
        const target = document.getElementById(id);
        return target && target.hidden === !open && target.getAnimations().length === 0;
      },
      { id: panelId, open: finalOpen },
      { timeout: 5_000 },
    );
    assert.equal(await button.getAttribute("aria-expanded"), String(finalOpen));
    if (finalOpen) {
      const state = await panel.evaluate((element) => ({
        client: element.clientHeight,
        scroll: element.scrollHeight,
        overflow: getComputedStyle(element).overflowY,
      }));
      assert.ok(
        state.client + 1 >= state.scroll,
        `${name}: panel clips content ${JSON.stringify(state)}`,
      );
      assert.notEqual(state.overflow, "scroll");
      assert.notEqual(state.overflow, "auto");
    }
    console.log(`PASS ${name} ${kind} final-${finalOpen ? "open" : "closed"}`);
  } finally {
    releaseImage();
    await context.close();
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
    const env =
      firefoxHome && name === "firefox"
        ? { ...process.env, CFFIXED_USER_HOME: firefoxHome }
        : process.env;
    let browser;
    try {
      browser = await engine.launch({ timeout: BROWSER_TIMEOUT_MS, env });
      browsers.add(browser);
      for (const kind of ["image", "viewport"]) {
        for (const finalOpen of [true, false])
          await verifyCase(browser, name, `${origin}${STORY_PATH}`, kind, finalOpen);
      }
    } catch (error) {
      failed = true;
      console.error(`FAIL ${name}: ${error.message}`);
    } finally {
      if (browser) {
        await browser.close();
        browsers.delete(browser);
      }
    }
  }
  if (failed) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await cleanup();
}
