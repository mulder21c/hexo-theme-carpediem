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

async function checkItemOrder(page, name, origin) {
  await page.goto(`${origin}/iframe.html`, { waitUntil: "load" });
  await page.evaluate(async (fixturePath) => {
    const fixture = await import(fixturePath);
    fixture.mountFixture("order");
  }, FIXTURE_PATH);
  await page
    .getByTestId("order-outlined-group-first")
    .getByRole("button")
    .first()
    .waitFor();
  await page.waitForFunction(
    () => !document.querySelector('[data-component="accordion"]'),
  );
  for (const variant of ["divided", "outlined", "filled"]) {
    for (const arrangement of ["group-first", "group-last", "single", "single-group"]) {
      const example = page.getByTestId(`order-${variant}-${arrangement}`);
      const buttons = example.getByRole("button");
      const styles = await buttons.evaluateAll((elements) =>
        elements.map((button) => {
          const item = button.parentElement;
          const itemStyle = getComputedStyle(item);
          const cornerStyle = getComputedStyle(
            itemStyle.borderStyle === "none" ? button : item,
          );
          return {
            borderTop: itemStyle.borderTopWidth,
            topRadius: Number.parseFloat(cornerStyle.borderTopLeftRadius),
            bottomRadius: Number.parseFloat(cornerStyle.borderBottomLeftRadius),
            inlineStyle: item.getAttribute("style"),
          };
        }),
      );
      assert.ok(styles.length > 0);
      for (const [index, style] of styles.entries()) {
        const first = index === 0;
        const last = index === styles.length - 1;
        assert.equal(style.inlineStyle, null);
        if (variant === "outlined") assert.equal(style.borderTop, first ? "1px" : "0px");
        if (variant === "divided") assert.equal(style.borderTop, first ? "0px" : "1px");
        if (variant !== "divided") {
          assert.equal(style.topRadius > 0, first);
          assert.equal(style.bottomRadius > 0, last);
        }
      }
      if (arrangement === "group-first") {
        const firstGroup = example
          .getByRole("button", { name: "Group first" })
          .locator("../..");
        const independent = example.getByRole("button", { name: "Independent first" });
        const getAppearance = () =>
          independent.evaluate((button) => ({
            borderTop: getComputedStyle(button.parentElement).borderTopWidth,
            itemRadius: getComputedStyle(button.parentElement).borderTopLeftRadius,
            headerRadius: getComputedStyle(button).borderTopLeftRadius,
          }));
        const before = await getAppearance();
        await firstGroup.evaluate((group) => {
          group.style.display = "none";
        });
        await page.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(resolve)),
        );
        assert.deepEqual(await getAppearance(), before);
      }
      console.log(`PASS ${name} ${variant} ${arrangement} DOM order`);
    }
  }
}

async function waitForMovement(panel, height, direction, distance = 2) {
  await panel.evaluate(
    async (element, { start, sign, minimum }) => {
      for (let frame = 0; frame < 40; frame += 1) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if ((element.getBoundingClientRect().height - start) * sign > minimum) return;
      }
      throw new Error(`Panel did not move in direction ${sign}`);
    },
    { start: height, sign: direction, minimum: distance },
  );
}

async function checkMotion(browser, name, origin) {
  const context = await browser.newContext({
    viewport: { width: 800, height: 600 },
    reducedMotion: "no-preference",
  });
  try {
    const page = await context.newPage();
    await page.goto(`${origin}/iframe.html`, { waitUntil: "load" });
    await page.evaluate(async (fixturePath) => {
      const fixture = await import(fixturePath);
      fixture.mountFixture("motion");
    }, FIXTURE_PATH);
    const button = page.getByRole("button", { name: "Motion question", exact: true });
    await button.waitFor();
    await page.waitForFunction(
      () => !document.querySelector('[data-component="accordion"]'),
    );
    const panel = page.locator(`[id="${await button.getAttribute("aria-controls")}"]`);
    await button.click();
    assert.equal(await button.getAttribute("aria-expanded"), "true");
    assert.equal(await panel.getAttribute("inert"), null);
    await waitForMovement(panel, 0, 1, 40);
    const opening = await panel.evaluateHandle((element) => {
      const animation = element.getAnimations()[0];
      return { animation, finish: animation?.onfinish };
    });
    assert.equal(
      await opening.evaluate((value) => value.animation?.playState),
      "running",
    );
    assert.equal(await opening.evaluate((value) => typeof value.finish), "function");
    await button.click();
    assert.equal(await button.getAttribute("aria-expanded"), "false");
    assert.notEqual(await panel.getAttribute("inert"), null);
    await waitForMovement(
      panel,
      await panel.evaluate((element) => element.getBoundingClientRect().height),
      -1,
    );
    await panel.waitFor({ state: "hidden" });

    await button.click();
    await page.waitForFunction(
      (element) => element.getBoundingClientRect().height > 230,
      await panel.elementHandle(),
    );
    await button.click();
    await waitForMovement(
      panel,
      await panel.evaluate((element) => element.getBoundingClientRect().height),
      -1,
    );
    const closing = await panel.evaluateHandle((element) => {
      const animation = element.getAnimations()[0];
      return { animation, finish: animation?.onfinish };
    });
    assert.equal(
      await closing.evaluate((value) => value.animation?.playState),
      "running",
    );
    assert.equal(await closing.evaluate((value) => typeof value.finish), "function");
    await button.click();
    assert.equal(await button.getAttribute("aria-expanded"), "true");
    assert.equal(await panel.getAttribute("inert"), null);
    await waitForMovement(
      panel,
      await panel.evaluate((element) => element.getBoundingClientRect().height),
      1,
    );
    await page.waitForFunction(
      (element) =>
        element.getBoundingClientRect().height > 230 &&
        element.getAnimations().length === 0,
      await panel.elementHandle(),
    );
    await page.evaluate(
      ([previousOpen, previousClose]) => {
        previousOpen.finish.call(previousOpen.animation, new Event("finish"));
        previousClose.finish.call(previousClose.animation, new Event("finish"));
      },
      [opening, closing],
    );
    assert.equal(await button.getAttribute("aria-expanded"), "true");
    assert.equal(await panel.isVisible(), true);

    const focusButton = page.getByRole("button", {
      name: "Focus motion question",
      exact: true,
    });
    const focusPanel = page.locator(
      `[id="${await focusButton.getAttribute("aria-controls")}"]`,
    );
    await focusButton.click();
    await page.waitForFunction(
      (element) => element.getBoundingClientRect().height > 30,
      await focusPanel.elementHandle(),
    );
    const animation = await focusPanel.evaluateHandle(
      (element) => element.getAnimations()[0],
    );
    assert.equal(await animation.evaluate((value) => value?.playState), "running");
    const height = await focusPanel.evaluate(
      (element) => element.getBoundingClientRect().height,
    );
    await page.keyboard.press("Tab");
    const field = page.getByLabel("Motion field");
    assert.equal(
      await field.evaluate((element) => document.activeElement === element),
      true,
    );
    await waitForMovement(focusPanel, height, 1, 5);
    assert.equal(
      await page.evaluate(
        ([element, value]) => element.getAnimations()[0] === value,
        [await focusPanel.elementHandle(), animation],
      ),
      true,
    );
    await page.waitForFunction(
      (element) => element.getAnimations().length === 0,
      await focusPanel.elementHandle(),
    );
    assert.equal(await focusButton.getAttribute("aria-expanded"), "true");
    assert.equal(
      await field.evaluate((element) => document.activeElement === element),
      true,
    );
    console.log(`PASS ${name} motion reversal and focus during motion`);
  } finally {
    await context.close();
  }

  const reducedContext = await browser.newContext({ reducedMotion: "reduce" });
  try {
    const page = await reducedContext.newPage();
    await page.goto(`${origin}/iframe.html`, { waitUntil: "load" });
    await page.evaluate(async (fixturePath) => {
      const fixture = await import(fixturePath);
      fixture.mountFixture("touch");
    }, FIXTURE_PATH);
    const button = page.getByRole("button", { name: "Motion preference" });
    await button.waitFor();
    await page.waitForFunction(
      () => !document.querySelector('[data-component="accordion"]'),
    );
    const panel = page.locator(`[id="${await button.getAttribute("aria-controls")}"]`);
    await button.click();
    assert.equal(await button.getAttribute("aria-expanded"), "true");
    assert.equal(await panel.isVisible(), true);
    assert.equal(await panel.evaluate((element) => element.getAnimations().length), 0);
    await button.click();
    assert.equal(await button.getAttribute("aria-expanded"), "false");
    assert.equal(await panel.isVisible(), false);
    console.log(`PASS ${name} reduced motion`);
  } finally {
    await reducedContext.close();
  }
}

async function checkMode(browser, name, origin, colorScheme, forcedColors) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 800 },
    colorScheme,
    forcedColors,
  });
  const page = await context.newPage();
  try {
    await page.goto(`${origin}/iframe.html`, { waitUntil: "load" });
    await page.evaluate(async (fixturePath) => {
      const fixture = await import(fixturePath);
      fixture.mountPresentation();
    }, FIXTURE_PATH);
    await page
      .getByTestId("small-divided")
      .getByRole("button", { name: "First question" })
      .waitFor();
    await page.waitForFunction(
      () => !document.querySelector('[data-component="accordion"]'),
    );
    if (
      forcedColors === "active" &&
      !(await page.evaluate(() => matchMedia("(forced-colors: active)").matches))
    ) {
      console.log(`UNVERIFIED ${name} forced colors: media feature not supported`);
      return;
    }
    assert.equal(await page.evaluate(() => innerWidth), 320);
    for (const size of ["small", "medium", "large"]) {
      for (const variant of ["divided", "outlined", "filled"]) {
        const example = page.getByTestId(`${size}-${variant}`);
        const header = example.getByRole("button", { name: "First question" });
        await header.waitFor();
        assert.equal(await header.isVisible(), true);
        assert.equal(await example.getByRole("button").count(), 3);
        const details = await header.evaluate((button) => {
          const parse = (value) => {
            const numbers = value.match(/[\d.]+/g)?.map(Number) ?? [];
            return [numbers[0] ?? 0, numbers[1] ?? 0, numbers[2] ?? 0, numbers[3] ?? 1];
          };
          const layers = [];
          let element = button;
          while (element) {
            const color = parse(getComputedStyle(element).backgroundColor);
            layers.push(color);
            if (color[3] === 1) break;
            element = element.parentElement;
          }
          const probe = document.createElement("div");
          probe.style.backgroundColor = "var(--bg-color-primary)";
          document.body.append(probe);
          let background = parse(getComputedStyle(probe).backgroundColor).slice(0, 3);
          probe.remove();
          for (const layer of layers.reverse()) {
            background = background.map(
              (channel, index) => layer[index] * layer[3] + channel * (1 - layer[3]),
            );
          }
          const foreground = parse(getComputedStyle(button).color);
          const luminance = (rgb) =>
            rgb
              .slice(0, 3)
              .map((part) => {
                const channel = part / 255;
                return channel <= 0.04045
                  ? channel / 12.92
                  : ((channel + 0.055) / 1.055) ** 2.4;
              })
              .reduce(
                (sum, part, index) => sum + part * [0.2126, 0.7152, 0.0722][index],
                0,
              );
          const values = [luminance(foreground), luminance(background)].sort(
            (a, b) => b - a,
          );
          return {
            contrast: (values[0] + 0.05) / (values[1] + 0.05),
            foreground,
            background,
            width: button.getBoundingClientRect().width,
            icon: Boolean(button.querySelector("svg")),
            minHeight: Number.parseFloat(getComputedStyle(button).minHeight),
            rem: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
          };
        });
        assert.ok(
          details.width > 0 && details.width <= 320,
          `${name} ${size} ${variant}: invalid width`,
        );
        assert.ok(details.icon, `${name} ${size} ${variant}: missing icon`);
        assert.ok(
          details.contrast >= 4.5,
          `${name} ${colorScheme} ${forcedColors} ${size} ${variant}: contrast ${details.contrast.toFixed(2)} ${JSON.stringify(details)}`,
        );
        if (variant === "filled" && size === "medium") {
          const second = example.getByRole("button", { name: "Second question" });
          const panelId = await second.getAttribute("aria-controls");
          const panel = page.locator(`[id="${panelId}"]`);
          const panelColors = await panel.evaluate((element) => {
            const parse = (color) => (color.match(/[\d.]+/g) ?? []).map(Number);
            const luminance = (color) =>
              color.slice(0, 3).reduce((sum, part, index) => {
                const value = part / 255;
                const linear =
                  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
                return sum + linear * [0.2126, 0.7152, 0.0722][index];
              }, 0);
            const background = parse(getComputedStyle(element).backgroundColor);
            const foreground = parse(getComputedStyle(element.firstElementChild).color);
            const documentBackground = parse(
              getComputedStyle(document.documentElement).backgroundColor,
            );
            const ratio = (a, b) => {
              const values = [luminance(a), luminance(b)].sort((a, b) => b - a);
              return (values[0] + 0.05) / (values[1] + 0.05);
            };
            return {
              opaque: background.length === 3 || background[3] === 1,
              textContrast: ratio(foreground, background),
              documentContrast: ratio(documentBackground, background),
            };
          });
          assert.equal(
            panelColors.opaque,
            true,
            `${name} ${colorScheme}: panel background missing`,
          );
          assert.ok(
            panelColors.textContrast >= 4.5,
            `${name} ${colorScheme}: panel text contrast ${panelColors.textContrast}`,
          );
          if (forcedColors === "none") {
            assert.ok(
              panelColors.documentContrast > 1.01,
              `${name} ${colorScheme}: panel background matches document`,
            );
          }
          if (colorScheme === "light" && forcedColors === "none") {
            const last = example.getByRole("button", { name: "Third question" });
            const lastPanelId = await last.getAttribute("aria-controls");
            const lastPanel = page.locator(`[id="${lastPanelId}"]`);
            assert.ok(
              Number.parseFloat(
                await last.evaluate(
                  (element) => getComputedStyle(element).borderBottomLeftRadius,
                ),
              ) > 0,
            );
            await last.click();
            assert.equal(await last.getAttribute("aria-expanded"), "true");
            await lastPanel.waitFor({ state: "visible" });
            assert.equal(
              await last.evaluate(
                (element) => getComputedStyle(element).borderBottomLeftRadius,
              ),
              "0px",
            );
            assert.ok(
              Number.parseFloat(
                await lastPanel.evaluate(
                  (element) => getComputedStyle(element).borderBottomLeftRadius,
                ),
              ) > 0,
            );
            await last.click();
            await lastPanel.waitFor({ state: "hidden" });
          }
        }
        if (colorScheme === "light" && forcedColors === "none") {
          const expectedHeight = { small: 2.25, medium: 2.75, large: 3.25 }[size];
          assert.ok(Math.abs(details.minHeight - expectedHeight * details.rem) < 0.5);
          await example.evaluate((element) =>
            element.style.setProperty("--accordion-focus", "rgb(1, 2, 3)"),
          );
          await header.focus();
          await page.keyboard.press("Tab");
          const second = example.getByRole("button", { name: "Second question" });
          await second.focus();
          assert.equal(
            await second.evaluate((element) => element.matches(":focus-visible")),
            true,
          );
          assert.deepEqual(
            await second.evaluate((element) => ({
              color: getComputedStyle(element).outlineColor,
              style: getComputedStyle(element).outlineStyle,
              width: getComputedStyle(element).outlineWidth,
            })),
            { color: "rgb(1, 2, 3)", style: "solid", width: "2px" },
          );
          await example.evaluate((element) =>
            element.style.removeProperty("--accordion-focus"),
          );
          const panelId = await header.getAttribute("aria-controls");
          const panel = page.locator(`[id="${panelId}"]`);
          for (const input of ["pointer", "Enter", "Space"]) {
            if (input === "pointer") await header.click();
            else await header.press(input);
            assert.equal(await header.getAttribute("aria-expanded"), "true");
            await panel.waitFor({ state: "visible" });
            if (input === "pointer") await header.click();
            else await header.press(input);
            assert.equal(await header.getAttribute("aria-expanded"), "false");
            await panel.waitFor({ state: "hidden" });
          }
        }
        console.log(
          `PASS ${name} ${colorScheme} ${forcedColors} ${size} ${variant} 320px`,
        );
      }
    }
    if (colorScheme === "light" && forcedColors === "none") {
      await checkItemOrder(page, name, origin);
    }
    await page.goto(
      `${origin}/iframe.html?id=molecules-accordion--long-content-and-images&viewMode=story`,
      { waitUntil: "load" },
    );
    const longHeader = page.getByRole("button", { name: /ALongUnbrokenHeader/ });
    const text = await longHeader
      .locator("span")
      .first()
      .evaluate((element) => ({
        client: element.clientWidth,
        scroll: element.scrollWidth,
        height: element.getBoundingClientRect().height,
        font: parseFloat(getComputedStyle(element).fontSize),
      }));
    assert.ok(text.scroll <= text.client + 1, `${name}: long header overflowed`);
    assert.ok(text.height > text.font * 1.5, `${name}: long header did not wrap`);
    await longHeader.click();
    const panelId = await longHeader.getAttribute("aria-controls");
    await page.waitForFunction((id) => {
      const panel = document.getElementById(id);
      return panel && !panel.hidden && panel.getAnimations().length === 0;
    }, panelId);
    const paragraph = await page.locator(`[id="${panelId}"] p`).evaluate((element) => ({
      client: element.clientWidth,
      scroll: element.scrollWidth,
      height: element.getBoundingClientRect().height,
    }));
    assert.ok(
      paragraph.scroll <= paragraph.client + 1 && paragraph.height > 0,
      `${name}: long body overflowed or was hidden`,
    );
    console.log(`PASS ${name} ${colorScheme} ${forcedColors} long-header 320px`);
  } finally {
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
      for (const scheme of ["light", "dark"])
        await checkMode(browser, name, origin, scheme, "none");
      await checkMode(browser, name, origin, "light", "active");
      await checkMotion(browser, name, origin);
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
