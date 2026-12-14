import { afterEach, describe, expect, it, vi } from "vitest";
import { AccordionManager } from "../accordion.ui";

const item = (name: string, open = false): string => `
  <div data-accordion-item>
    <button type="button" aria-expanded="${open}" aria-controls="panel-${name}">${name}</button>
    <div id="panel-${name}" data-accordion-panel ${open ? "" : "hidden"}>${name} answer</div>
  </div>`;

function deferClickRegistration(button: HTMLButtonElement): () => void {
  const addListener = button.addEventListener.bind(button);
  let complete: (() => void) | undefined;
  vi.spyOn(button, "addEventListener").mockImplementation((type, listener, options) => {
    if (type === "click") complete = () => addListener(type, listener, options);
    else addListener(type, listener, options);
  });
  return () => {
    if (!complete) throw new Error("Click listener was not registered");
    complete();
  };
}

describe("AccordionManager groups", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("isolates single-open groups, multiple-open groups, independent items, and roots", () => {
    document.body.innerHTML = `
      <div id="root-one" data-component="accordion">
        <div data-accordion-group data-accordion-multiple="false">${item("single-a")}${item("single-b")}</div>
        <div data-accordion-group data-accordion-multiple="true">${item("multi-a")}${item("multi-b")}</div>
        ${item("independent-a")}${item("independent-b")}
      </div>
      <div id="root-two" data-component="accordion">
        <div data-accordion-group data-accordion-multiple="false">${item("other-a", true)}${item("other-b")}</div>
      </div>`;
    const firstRoot = document.getElementById("root-one")!;
    const secondRoot = document.getElementById("root-two")!;
    const firstManager = new AccordionManager(firstRoot);
    const secondManager = new AccordionManager(secondRoot);
    const button = (name: string) => {
      const element = [...document.querySelectorAll("button")].find(
        (node) => node.textContent === name,
      );
      if (!element) throw new Error(`Button ${name} was not found`);
      return element;
    };

    button("single-a").click();
    button("single-b").click();
    expect(button("single-a")).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("panel-single-a")).toHaveAttribute("hidden");
    expect(button("single-b")).toHaveAttribute("aria-expanded", "true");
    button("single-b").click();
    expect(button("single-b")).toHaveAttribute("aria-expanded", "false");

    for (const name of ["multi-a", "multi-b", "independent-a", "independent-b"]) {
      button(name).click();
      expect(button(name)).toHaveAttribute("aria-expanded", "true");
      expect(document.getElementById(`panel-${name}`)).not.toHaveAttribute("hidden");
    }
    expect(button("other-a")).toHaveAttribute("aria-expanded", "true");
    expect(button("other-b")).toHaveAttribute("aria-expanded", "false");
    button("other-b").click();
    expect(button("other-a")).toHaveAttribute("aria-expanded", "false");
    expect(button("multi-a")).toHaveAttribute("aria-expanded", "true");
    firstManager.destroy();
    secondManager.destroy();
  });

  it("keeps hidden items in single-open group state and restores them closed", () => {
    document.body.innerHTML = `<div data-component="accordion"><div data-accordion-group data-accordion-multiple="false">${item("hidden-a", true)}${item("visible-b")}</div></div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const [firstItem] = root.querySelectorAll<HTMLElement>("[data-accordion-item]");
    const [first, second] = root.querySelectorAll("button");
    const manager = new AccordionManager(root);

    firstItem!.hidden = true;
    expect(first).toHaveAttribute("aria-expanded", "true");
    second!.click();
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("panel-hidden-a")).toHaveAttribute("hidden");
    expect(second).toHaveAttribute("aria-expanded", "true");
    firstItem!.hidden = false;
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(second).toHaveAttribute("aria-expanded", "true");
    manager.destroy();
  });

  it("preserves user choices when another initially open multiple-group item becomes ready late", () => {
    document.body.innerHTML = `<div data-component="accordion"><div data-accordion-group data-accordion-multiple="true">${item("early", true)}${item("late", true)}</div></div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const [early, late] = root.querySelectorAll("button");
    const completeRegistration = deferClickRegistration(late!);
    const manager = new AccordionManager(root);

    early!.click();
    late!.click();
    expect(early).toHaveAttribute("aria-expanded", "false");
    expect(late).toHaveAttribute("aria-expanded", "true");
    completeRegistration();
    expect(early).toHaveAttribute("aria-expanded", "false");
    expect(late).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById("panel-early")).toHaveAttribute("hidden");
    expect(document.getElementById("panel-late")).not.toHaveAttribute("hidden");
    late!.click();
    expect(late).toHaveAttribute("aria-expanded", "false");
    manager.destroy();
  });

  it("keeps a newer single-group selection when a previously open item becomes ready late", () => {
    document.body.innerHTML = `<div data-component="accordion"><div data-accordion-group data-accordion-multiple="false">${item("early-single")}${item("late-single", true)}</div></div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const [early, late] = root.querySelectorAll("button");
    const completeRegistration = deferClickRegistration(late!);
    const manager = new AccordionManager(root);

    early!.click();
    late!.click();
    expect(early).toHaveAttribute("aria-expanded", "true");
    expect(late).toHaveAttribute("aria-expanded", "false");
    completeRegistration();
    expect(early).toHaveAttribute("aria-expanded", "true");
    expect(late).toHaveAttribute("aria-expanded", "false");
    late!.click();
    expect(early).toHaveAttribute("aria-expanded", "false");
    expect(late).toHaveAttribute("aria-expanded", "true");
    manager.destroy();
  });
});
