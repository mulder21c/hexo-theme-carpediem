import { afterEach, describe, expect, it } from "vitest";
import { AccordionManager } from "../accordion.ui";

const item = (name: string): string => `
  <div data-accordion-item>
    <button type="button" aria-expanded="false" aria-controls="panel-${name}">${name}</button>
    <div id="panel-${name}" data-accordion-panel hidden>${name} answer</div>
  </div>`;

function key(button: HTMLButtonElement, name: string, options: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key: name,
    bubbles: true,
    cancelable: true,
    ...options,
  });
  button.dispatchEvent(event);
  return event;
}

describe("AccordionManager keyboard navigation", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("moves across groups and wraps using ArrowUp, ArrowDown, Home, and End", () => {
    document.body.innerHTML = `<div data-component="accordion"><div data-accordion-group data-accordion-multiple="false">${item("first")}${item("second")}</div>${item("third")}</div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const [first, second, third] = root.querySelectorAll("button");
    const manager = new AccordionManager(root);
    first!.focus();
    expect(key(first!, "ArrowUp").defaultPrevented).toBe(true);
    expect(third).toHaveFocus();
    expect(key(third!, "ArrowDown").defaultPrevented).toBe(true);
    expect(first).toHaveFocus();
    key(first!, "ArrowDown");
    expect(second).toHaveFocus();
    key(second!, "End");
    expect(third).toHaveFocus();
    key(third!, "Home");
    expect(first).toHaveFocus();
    for (const button of [first, second, third]) {
      expect(button).toHaveAttribute("aria-expanded", "false");
    }
    manager.destroy();
  });

  it("ignores modifier combinations and unrelated keys without preventing defaults", () => {
    document.body.innerHTML = `<div data-component="accordion">${item("first")}${item("second")}</div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const [first] = root.querySelectorAll("button");
    const manager = new AccordionManager(root);
    first!.focus();
    for (const options of [
      { ctrlKey: true },
      { altKey: true },
      { metaKey: true },
      { shiftKey: true },
    ]) {
      expect(key(first!, "ArrowDown", options).defaultPrevented).toBe(false);
      expect(first).toHaveFocus();
    }
    expect(key(first!, "ArrowLeft").defaultPrevented).toBe(false);
    expect(first).toHaveFocus();
    manager.destroy();
  });

  it("prevents the default even when only one header is available", () => {
    document.body.innerHTML = `<div data-component="accordion">${item("only")}</div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const button = root.querySelector("button")!;
    const manager = new AccordionManager(root);
    button.focus();
    expect(key(button, "ArrowDown").defaultPrevented).toBe(true);
    expect(button).toHaveFocus();
    manager.destroy();
    expect(key(button, "ArrowDown").defaultPrevented).toBe(false);
  });

  it("returns focus to a closing panel's header before hiding it", () => {
    document.body.innerHTML = `
      <div data-component="accordion">
        <div data-accordion-group data-accordion-multiple="false">
          <div data-accordion-item>
            <button type="button" aria-expanded="true" aria-controls="first-panel">First</button>
            <div id="first-panel" data-accordion-panel><input aria-label="First input"></div>
          </div>
          ${item("second")}
        </div>
      </div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const [first, second] = root.querySelectorAll("button");
    const panel = document.getElementById("first-panel")!;
    const input = panel.querySelector("input")!;
    const manager = new AccordionManager(root);
    input.focus();
    let hiddenWhenFocused: HTMLElement["hidden"] | undefined;
    first!.addEventListener("focus", () => {
      hiddenWhenFocused = panel.hidden;
    });

    second!.click();
    expect(first).toHaveFocus();
    expect(hiddenWhenFocused).toBe(false);
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(panel).toHaveAttribute("hidden");
    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById("panel-second")).not.toHaveAttribute("hidden");
    manager.destroy();
  });

  it("skips headers hidden by ancestors, inert, disabled controls, and disabled fieldsets", () => {
    document.body.innerHTML = `<div data-component="accordion">${item("first")}${item("hidden")}${item("inert")}${item("css")}${item("disabled")}${item("fieldset")}${item("last")}</div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const buttons = [...root.querySelectorAll("button")];
    const manager = new AccordionManager(root);
    buttons[1]!.parentElement!.hidden = true;
    buttons[2]!.parentElement!.setAttribute("inert", "");
    buttons[3]!.parentElement!.style.display = "none";
    buttons[4]!.disabled = true;
    const fieldset = document.createElement("fieldset");
    fieldset.disabled = true;
    buttons[5]!.parentElement!.before(fieldset);
    fieldset.append(buttons[5]!.parentElement!);

    buttons[0]!.focus();
    expect(key(buttons[0]!, "ArrowDown").defaultPrevented).toBe(true);
    expect(buttons[6]).toHaveFocus();
    key(buttons[6]!, "Home");
    expect(buttons[0]).toHaveFocus();
    key(buttons[0]!, "End");
    expect(buttons[6]).toHaveFocus();
    fieldset.disabled = false;
    key(buttons[6]!, "ArrowUp");
    expect(buttons[5]).toHaveFocus();
    manager.destroy();
  });

  it("includes a header in the first legend of a disabled fieldset", () => {
    document.body.innerHTML = `<fieldset disabled><legend><div data-component="accordion">${item("first")}${item("second")}</div></legend></fieldset>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const [first, second] = root.querySelectorAll("button");
    const manager = new AccordionManager(root);
    first!.focus();
    key(first!, "ArrowDown");
    expect(second).toHaveFocus();
    manager.destroy();
  });

  it("includes a header that overrides an ancestor's hidden visibility", () => {
    document.body.innerHTML = `<div data-component="accordion">${item("first")}${item("visible-override")}</div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const [first, second] = root.querySelectorAll("button");
    const manager = new AccordionManager(root);
    second!.parentElement!.style.visibility = "hidden";
    second!.style.visibility = "visible";
    first!.focus();
    key(first!, "ArrowDown");
    expect(second).toHaveFocus();
    manager.destroy();
  });

  it("skips a header inside closed details until the details are opened", () => {
    document.body.innerHTML = `<div data-component="accordion">${item("first")}${item("details")}${item("last")}</div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const [first, middle, last] = root.querySelectorAll("button");
    const manager = new AccordionManager(root);
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = "More";
    details.append(summary);
    middle!.parentElement!.before(details);
    details.append(middle!.parentElement!);

    first!.focus();
    key(first!, "ArrowDown");
    expect(last).toHaveFocus();
    details.open = true;
    key(last!, "ArrowUp");
    expect(middle).toHaveFocus();
    manager.destroy();
  });
});
