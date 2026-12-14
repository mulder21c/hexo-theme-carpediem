import assert from "node:assert/strict";
import { spawn } from "node:child_process";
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
const AREAS = ["content", "icon", "padding"];
const INPUTS = ["pointer", "touch"];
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

async function getPoints(page) {
  return page.getByRole("button", { name: "Motion preference" }).evaluate((button) => {
    const content = button.querySelector("span");
    const icon = button.querySelector("svg");
    if (!content?.firstChild || !icon)
      throw new Error("Header content or icon is missing");
    const text = document.createRange();
    text.selectNodeContents(content);
    const contentRect = text.getBoundingClientRect();
    const iconRect = icon.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const padding = Number.parseFloat(getComputedStyle(button).paddingLeft);
    if (!(padding > 0 && contentRect.width > 0 && iconRect.width > 0)) {
      throw new Error("Header content, icon, and padding must have positive area");
    }
    const center = (rect) => ({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
    const points = {
      content: center(contentRect),
      icon: center(iconRect),
      padding: {
        x: buttonRect.left + padding / 2,
        y: buttonRect.top + buttonRect.height / 2,
      },
    };
    const inside = (point, rect) =>
      point.x >= rect.left &&
      point.x <= rect.right &&
      point.y >= rect.top &&
      point.y <= rect.bottom;
    if (inside(points.padding, contentRect) || inside(points.padding, iconRect)) {
      throw new Error("Padding target overlaps the content or icon");
    }
    for (const [area, point] of Object.entries(points)) {
      const hit = document.elementFromPoint(point.x, point.y);
      if (!hit || !button.contains(hit))
        throw new Error(`${area} is not inside the header hit area`);
    }
    return points;
  });
}

async function checkState(page, expanded) {
  await page.waitForFunction((expected) => {
    const button = [...document.querySelectorAll("button")].find(
      (element) => element.textContent?.trim() === "Motion preference",
    );
    const panel = document.getElementById(button?.getAttribute("aria-controls") ?? "");
    return Boolean(panel) && panel.hidden === !expected;
  }, expanded);
  const state = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll("button")].filter((button) =>
      ["Motion preference", "Other preference"].includes(button.textContent?.trim()),
    );
    return buttons.map((button) => {
      const panel = document.getElementById(button.getAttribute("aria-controls"));
      return {
        expanded: button.getAttribute("aria-expanded"),
        visible: Boolean(
          panel &&
          !panel.hidden &&
          getComputedStyle(panel).display !== "none" &&
          getComputedStyle(panel).visibility !== "hidden" &&
          panel.getClientRects().length > 0,
        ),
      };
    });
  });
  assert.deepEqual(state, [
    { expanded: String(expanded), visible: expanded },
    { expanded: "true", visible: true },
  ]);
}

async function checkEngine(name, browserType, url) {
  const env =
    firefoxHome && name === "firefox"
      ? { ...process.env, CFFIXED_USER_HOME: firefoxHome }
      : process.env;
  const browser = await browserType.launch({ timeout: BROWSER_TIMEOUT_MS, env });
  browsers.add(browser);
  try {
    const context = await browser.newContext({
      hasTouch: true,
      viewport: { width: 800, height: 600 },
    });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "load" });
    await page.evaluate(async (fixturePath) => {
      const fixture = await import(fixturePath);
      fixture.mountFixture("touch");
    }, FIXTURE_PATH);
    await page.getByRole("button", { name: "Motion preference" }).waitFor();
    await page.waitForFunction(
      () => !document.querySelector('[data-component="accordion"]'),
    );
    const points = await getPoints(page);
    const firstHeader = page.getByRole("button", { name: "Motion preference" });
    const viewport = page.viewportSize();
    assert.ok(viewport);
    await page.mouse.move(0, viewport.height - 1);
    const idleBackground = await firstHeader.evaluate(
      (button) => getComputedStyle(button).backgroundColor,
    );
    await page.mouse.move(points.content.x, points.content.y);
    const hoverBackground = await firstHeader.evaluate(
      (button) => getComputedStyle(button).backgroundColor,
    );
    assert.notEqual(
      hoverBackground,
      idleBackground,
      `${name} hover background did not change`,
    );
    console.log(`PASS ${name} pointer hover`);
    for (const input of INPUTS) {
      for (const area of AREAS) {
        await checkState(page, false);
        const { x, y } = points[area];
        for (const expanded of [true, false]) {
          if (input === "touch") await page.touchscreen.tap(x, y);
          else await page.mouse.click(x, y);
          await checkState(page, expanded);
        }
        console.log(`PASS ${name} ${input} ${area}`);
      }
    }
    const colors = [];
    for (const colorScheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme });
      colors.push(await firstHeader.evaluate((button) => getComputedStyle(button).color));
    }
    assert.notEqual(colors[0], colors[1], `${name} light and dark text colors match`);
    await page.evaluate(() =>
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
    );
    const openIcon = page
      .getByRole("button", { name: "Other preference" })
      .locator("svg");
    await page.waitForFunction(
      (icon) => {
        const transform = getComputedStyle(icon).transform;
        return (
          transform !== "none" && Math.abs(new DOMMatrixReadOnly(transform).a + 1) < 0.01
        );
      },
      await openIcon.elementHandle(),
    );
    console.log(`PASS ${name} light/dark and restored icon`);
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
      await checkEngine(name, engine, `${origin}${STORY_PATH}`);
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
