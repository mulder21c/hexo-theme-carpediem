import { afterEach, describe, expect, it, vi } from "vitest";
import { AccordionManager } from "../accordion.ui";

const item = (id: string): string => `
  <div data-accordion-item>
    <button type="button" aria-expanded="false" aria-controls="${id}">Question</button>
    <div id="${id}" data-accordion-panel hidden>Answer</div>
  </div>`;

describe("AccordionManager target selection", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it("accepts an element, its ID, and the exact component selector", () => {
    document.body.innerHTML = `<div id="first" data-component="accordion">${item("panel")}</div>`;
    const root = document.getElementById("first");
    expect(root).not.toBeNull();

    expect(() => new AccordionManager(root!)).not.toThrow();
    for (const target of ["first", "#first", '[data-component="accordion"]']) {
      document.body.innerHTML = `<div id="first" data-component="accordion">${item("panel")}</div>`;
      expect(() => new AccordionManager(target)).not.toThrow();
    }
  });

  it("rejects missing IDs, arbitrary selectors, and ambiguous component selectors", () => {
    document.body.innerHTML =
      '<div data-component="accordion"></div><div data-component="accordion"></div>';

    expect(() => new AccordionManager("missing")).toThrow();
    expect(() => new AccordionManager(".accordion")).toThrow();
    expect(() => new AccordionManager('[data-component="accordion"]')).toThrow();
  });

  it("returns safely when document is unavailable", () => {
    vi.stubGlobal("document", undefined);
    expect(() => new AccordionManager()).not.toThrow();
  });
});

describe("AccordionManager bootstrap", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("preserves all bootstrap data on validation failure and accepts a corrected retry", () => {
    document.body.innerHTML = `<div data-component="accordion"><div data-accordion-group data-accordion-multiple="false">${item("first")}${item("second")}</div></div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const button = root.querySelectorAll("button")[1]!;
    button.setAttribute("aria-controls", "missing");
    const original = root.cloneNode(true);

    expect(() => new AccordionManager(root)).toThrow();
    expect(root.isEqualNode(original)).toBe(true);

    button.setAttribute("aria-controls", "second");
    expect(() => new AccordionManager(root)).not.toThrow();
    expect(root.hasAttribute("data-component")).toBe(false);
    expect(root.querySelector("[data-accordion-item]")).toBeNull();
    expect(root.querySelector("[data-accordion-group]")).toBeNull();
    expect(root.querySelector("[data-accordion-panel]")).toBeNull();
  });

  it("rejects invalid group options and conflicting initially open items", () => {
    document.body.innerHTML = `<div data-component="accordion"><div data-accordion-group data-accordion-multiple="invalid">${item("first")}${item("second")}</div></div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const group = root.firstElementChild!;
    const original = root.outerHTML;
    expect(() => new AccordionManager(root)).toThrow();
    expect(root.outerHTML).toBe(original);

    group.setAttribute("data-accordion-multiple", "false");
    root.querySelectorAll("button").forEach((button) => {
      button.setAttribute("aria-expanded", "true");
    });
    root.querySelectorAll("[data-accordion-panel]").forEach((panel) => {
      panel.removeAttribute("hidden");
    });
    expect(() => new AccordionManager(root)).toThrow();
  });
});

describe("AccordionManager ownership", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("owns one root, makes same-root initialization a no-op, and restores bootstrap on destroy", () => {
    document.body.innerHTML = `<div id="first" data-component="accordion"><div data-accordion-group data-accordion-multiple="false">${item("first-panel")}</div></div><div id="second" data-component="accordion">${item("second-panel")}</div>`;
    const root = document.getElementById("first")!;
    const original = root.cloneNode(true);
    const manager = new AccordionManager(root);
    expect(() => manager.initialize(root)).not.toThrow();
    expect(() => manager.initialize("first")).not.toThrow();
    expect(() => new AccordionManager(root)).toThrow();
    expect(() => manager.initialize("second")).toThrow();

    manager.destroy();
    expect(root.isEqualNode(original)).toBe(true);
    expect(() => manager.initialize(root)).toThrow();
    const replacement = new AccordionManager(root);
    replacement.destroy();
    expect(root.isEqualNode(original)).toBe(true);
  });
});

describe("Accordion display order", () => {
  it("does not write position styles when a group is hidden", async () => {
    document.body.innerHTML = `<div data-component="accordion"><div data-accordion-group data-accordion-multiple="false"><div data-accordion-item data-accordion-position="first"><button aria-expanded="false" aria-controls="first-order">First</button><div id="first-order" data-accordion-panel hidden></div></div></div><div data-accordion-item data-accordion-position="last"><button aria-expanded="false" aria-controls="second-order">Second</button><div id="second-order" data-accordion-panel hidden></div></div></div>`;
    const root = document.querySelector("[data-component]")!;
    const group = root.firstElementChild as HTMLElement;
    const [first, second] = root.querySelectorAll<HTMLElement>(
      "[data-accordion-position]",
    );
    const manager = new AccordionManager(root);
    group.style.display = "none";
    await Promise.resolve();
    expect(first).not.toHaveAttribute("data-accordion-position");
    expect(second).not.toHaveAttribute("data-accordion-position");
    expect(first).not.toHaveAttribute("style");
    expect(second).not.toHaveAttribute("style");
    manager.destroy();
    expect(first).toHaveAttribute("data-accordion-position", "first");
    expect(second).toHaveAttribute("data-accordion-position", "last");
    expect(first).not.toHaveAttribute("style");
    expect(second).not.toHaveAttribute("style");
    document.body.innerHTML = "";
  });
});

describe("Accordion authored panel content", () => {
  it("allows an unrelated button with aria-controls inside a panel", () => {
    document.body.innerHTML = `<div data-component="accordion"><div data-accordion-item><button aria-expanded="true" aria-controls="content-panel">Question</button><div id="content-panel" data-accordion-panel><button aria-controls="author-help">Help</button><div id="author-help">Help text</div></div></div></div>`;
    const root = document.querySelector("[data-component]")!;
    const header = root.querySelector<HTMLButtonElement>(
      'button[aria-controls="content-panel"]',
    )!;
    const manager = new AccordionManager(root);
    header.click();
    expect(header).toHaveAttribute("aria-expanded", "false");
    manager.destroy();
    document.body.innerHTML = "";
  });

  it("locates a header button inside its semantic heading", () => {
    document.body.innerHTML = `<div data-component="accordion"><div data-accordion-item><h3><button aria-expanded="false" aria-controls="heading-panel">Question</button></h3><div id="heading-panel" data-accordion-panel hidden>Answer</div></div></div>`;
    const root = document.querySelector("[data-component]")!;
    const button = root.querySelector("button")!;
    const manager = new AccordionManager(root);
    button.click();
    expect(button).toHaveAttribute("aria-expanded", "true");
    manager.destroy();
    document.body.innerHTML = "";
  });
});
