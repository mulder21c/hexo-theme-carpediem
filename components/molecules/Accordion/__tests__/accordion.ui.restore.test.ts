import { afterEach, describe, expect, it } from "vitest";
import { AccordionManager } from "../accordion.ui";

describe("AccordionManager bfcache restoration", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("retains the last stable state and accessibility after a persisted page restoration", () => {
    document.body.innerHTML = `
      <div data-component="accordion">
        <div data-accordion-item>
          <button type="button" aria-expanded="true" aria-controls="originally-open">First</button>
          <div id="originally-open" data-accordion-panel>First answer</div>
        </div>
        <div data-accordion-item>
          <button type="button" aria-expanded="false" aria-controls="originally-closed">Second</button>
          <div id="originally-closed" data-accordion-panel hidden>Second answer</div>
        </div>
      </div>`;
    const root = document.querySelector('[data-component="accordion"]')!;
    const [first, second] = root.querySelectorAll("button");
    const manager = new AccordionManager(root);
    first!.click();
    second!.click();

    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));

    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("originally-open")).toHaveAttribute("hidden");
    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById("originally-closed")).not.toHaveAttribute("hidden");
    manager.destroy();
  });
});

describe("Accordion transition restoration", () => {
  it("finishes the last requested state after bfcache restoration and ignores stale completion", () => {
    document.body.innerHTML = `<div data-component="accordion"><div data-accordion-item><button aria-expanded="false" aria-controls="restore-panel">Question</button><div id="restore-panel" data-accordion-panel hidden>Answer</div></div></div>`;
    const root = document.querySelector("[data-component]")!;
    const button = root.querySelector("button")!;
    const panel = root.querySelector<HTMLElement>("#restore-panel")!;
    Object.defineProperty(panel, "scrollHeight", { value: 100, configurable: true });
    const animations: {
      onfinish: (() => void) | null;
      cancel: ReturnType<typeof vi.fn>;
    }[] = [];
    Object.defineProperty(panel, "animate", {
      configurable: true,
      value: () => {
        const animation = { onfinish: null, cancel: vi.fn() };
        animations.push(animation);
        return animation;
      },
    });
    const manager = new AccordionManager(root);
    button.click();
    const openFinish = animations[0]?.onfinish;
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    expect(animations[0]?.cancel).toHaveBeenCalled();
    expect(panel.hidden).toBe(false);
    expect(button).toHaveAttribute("aria-expanded", "true");
    openFinish?.();
    button.click();
    const closeFinish = animations[1]?.onfinish;
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    expect(animations[1]?.cancel).toHaveBeenCalled();
    expect(panel.hidden).toBe(true);
    expect(button).toHaveAttribute("aria-expanded", "false");
    closeFinish?.();
    expect(panel.hidden).toBe(true);
    manager.destroy();
    document.body.innerHTML = "";
  });
});
