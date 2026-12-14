import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccordionManager } from "../accordion.ui";
import Accordion from "../index";

function renderAccordion(): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.innerHTML = renderToStaticMarkup(
    <Accordion size="small" variant="outlined">
      <Accordion.Group>
        <Accordion.Item>
          <Accordion.Header>First</Accordion.Header>
          <Accordion.Panel>
            <span data-author="preserved">Answer</span>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header>Second</Accordion.Header>
          <Accordion.Panel>Second answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion.Group>
    </Accordion>,
  );
  document.body.append(wrapper);
  return wrapper.firstElementChild as HTMLElement;
}

describe("Accordion bootstrap handoff", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("removes all component bootstrap data after initialization and preserves author data", () => {
    const root = renderAccordion();
    const buttons = root.querySelectorAll("button");
    const before = root.cloneNode(true);
    const manager = new AccordionManager(root);
    expect(root).not.toHaveAttribute("data-size");
    expect(root).not.toHaveAttribute("data-variant");
    expect(root).not.toHaveAttribute("data-component");
    expect(
      root.querySelector(
        "[data-accordion-group], [data-accordion-item], [data-accordion-panel], [data-accordion-multiple], [data-accordion-position]",
      ),
    ).toBeNull();
    expect(root.querySelector("[data-author]")).toHaveAttribute(
      "data-author",
      "preserved",
    );
    buttons[0]!.click();
    expect(buttons[0]).toHaveAttribute("aria-expanded", "true");
    manager.destroy();
    expect(root.isEqualNode(before)).toBe(true);
  });

  it("keeps bootstrap data present until header listeners are registered", () => {
    const root = renderAccordion();
    const button = root.querySelector("button")!;
    const add = button.addEventListener.bind(button);
    const observations: boolean[] = [];
    vi.spyOn(button, "addEventListener").mockImplementation((type, listener, options) => {
      if (type === "click" || type === "keydown")
        observations.push(root.hasAttribute("data-component"));
      add(type, listener, options);
    });
    const manager = new AccordionManager(root);
    expect(observations).toEqual([true, true]);
    expect(root).not.toHaveAttribute("data-component");
    manager.destroy();
  });

  it("preserves author styles during initialization and destruction", () => {
    const root = renderAccordion();
    const item = root.querySelector<HTMLElement>("[data-accordion-item]")!;
    item.style.setProperty("--accordion-top-radius", "9px");
    item.style.color = "red";
    const manager = new AccordionManager(root);
    expect(item.style.getPropertyValue("--accordion-top-radius")).toBe("9px");
    item.style.color = "blue";
    manager.destroy();
    expect(item.style.getPropertyValue("--accordion-top-radius")).toBe("9px");
    expect(item.style.color).toBe("blue");
  });

  it("restores bootstrap and releases ownership if listener registration fails", () => {
    const root = renderAccordion();
    const button = root.querySelector("button")!;
    const before = root.outerHTML;
    const add = button.addEventListener.bind(button);
    const spy = vi
      .spyOn(button, "addEventListener")
      .mockImplementation((type, listener, options) => {
        if (type === "keydown") throw new Error("listener setup failed");
        add(type, listener, options);
      });
    expect(() => new AccordionManager(root)).toThrow("listener setup failed");
    expect(root.outerHTML).toBe(before);
    button.click();
    expect(button).toHaveAttribute("aria-expanded", "false");
    spy.mockRestore();
    const retry = new AccordionManager(root);
    button.click();
    expect(button).toHaveAttribute("aria-expanded", "true");
    retry.destroy();
  });
});
