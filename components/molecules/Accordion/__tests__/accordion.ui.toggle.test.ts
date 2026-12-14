import { afterEach, describe, expect, it } from "vitest";
import { AccordionManager } from "../accordion.ui";

describe("AccordionManager independent items", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("toggles each panel and accessible state independently and removes its listener on destroy", () => {
    document.body.innerHTML = `
      <div data-component="accordion">
        <div data-accordion-item>
          <button type="button" aria-expanded="false" aria-controls="first-panel">First</button>
          <div id="first-panel" data-accordion-panel hidden>First answer</div>
        </div>
        <div data-accordion-item>
          <button type="button" aria-expanded="true" aria-controls="second-panel">Second</button>
          <div id="second-panel" data-accordion-panel>Second answer</div>
        </div>
      </div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const [first, second] = root.querySelectorAll("button");
    const firstPanel = root.querySelector<HTMLElement>("#first-panel")!;
    const secondPanel = root.querySelector<HTMLElement>("#second-panel")!;
    const manager = new AccordionManager(root);

    first!.click();
    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(firstPanel.hidden).toBe(false);
    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(secondPanel.hidden).toBe(false);
    second!.click();
    expect(second).toHaveAttribute("aria-expanded", "false");
    expect(secondPanel.hidden).toBe(true);
    expect(firstPanel.hidden).toBe(false);
    first!.click();
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(firstPanel.hidden).toBe(true);

    manager.destroy();
    first!.click();
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(firstPanel.hidden).toBe(true);
  });

  it("keeps the same radio node and its live form state across closing and reopening", () => {
    document.body.innerHTML = `
      <form>
        <div data-component="accordion">
          <div data-accordion-item>
            <button type="button" aria-expanded="true" aria-controls="panel">Question</button>
            <div id="panel" data-accordion-panel><input type="radio" name="choice" value="a"></div>
          </div>
        </div>
        <input type="radio" name="choice" value="b">
      </form>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const button = root.querySelector("button")!;
    const first = root.querySelector<HTMLInputElement>('input[value="a"]')!;
    const second = document.querySelector<HTMLInputElement>('input[value="b"]')!;
    const manager = new AccordionManager(root);

    first.click();
    expect(first.checked).toBe(true);
    button.click();
    second.click();
    expect(first.checked).toBe(false);
    expect(second.checked).toBe(true);
    button.click();

    expect(root.querySelector('input[value="a"]')).toBe(first);
    expect(first.checked).toBe(false);
    expect(second.checked).toBe(true);
    manager.destroy();
  });
});
