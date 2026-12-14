import { afterEach, describe, expect, it, vi } from "vitest";
import { AccordionManager } from "../accordion.ui";

describe("Accordion transitions", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("reverses in either direction without waiting and ignores stale completions", () => {
    document.body.innerHTML = `<div data-component="accordion" style="--accordion-transition-duration: 350ms; --accordion-transition-easing: linear">
      <div data-accordion-item><button aria-expanded="false" aria-controls="panel">Question</button><div id="panel" data-accordion-panel hidden>Answer</div></div></div>`;
    const root = document.querySelector("[data-component]")!;
    const button = root.querySelector("button")!;
    const panel = root.querySelector<HTMLElement>("#panel")!;
    Object.defineProperty(panel, "scrollHeight", { value: 120, configurable: true });
    vi.spyOn(panel, "getBoundingClientRect").mockReturnValue({ height: 45 } as DOMRect);
    const animations: {
      onfinish: (() => void) | null;
      cancel: ReturnType<typeof vi.fn>;
    }[] = [];
    const animate = vi.fn(
      (
        _frames: Keyframe[] | PropertyIndexedKeyframes | null,
        _options?: number | KeyframeAnimationOptions,
      ) => {
        const animation = { onfinish: null, cancel: vi.fn() };
        animations.push(animation);
        return animation as unknown as Animation;
      },
    );
    Object.defineProperty(panel, "animate", { value: animate, configurable: true });
    const manager = new AccordionManager(root);

    button.click();
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(panel.hidden).toBe(false);
    expect(animate).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ duration: 350, easing: "linear" }),
    );
    const firstFinish = animations[0]?.onfinish;
    button.click();
    expect(animations[0]?.cancel).toHaveBeenCalled();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(panel).toHaveAttribute("inert");
    expect(animate).toHaveBeenCalledTimes(2);
    expect(animate.mock.calls[1]?.[0]).toEqual([{ height: "45px" }, { height: "0px" }]);
    firstFinish?.();
    expect(button).toHaveAttribute("aria-expanded", "false");
    const secondFinish = animations[1]?.onfinish;
    button.click();
    expect(animations[1]?.cancel).toHaveBeenCalled();
    expect(animate).toHaveBeenCalledTimes(3);
    expect(animate.mock.calls[2]?.[0]).toEqual([{ height: "45px" }, { height: "120px" }]);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(panel).not.toHaveAttribute("inert");
    secondFinish?.();
    expect(panel.hidden).toBe(false);
    animations[2]?.onfinish?.();
    expect(panel.hidden).toBe(false);
    manager.destroy();
  });
});

describe("Accordion transition environment", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it.each(["0ms", "0s", "invalid", "-1ms"])(
    "completes immediately for duration %s",
    (duration) => {
      document.body.innerHTML = `<div data-component="accordion"><div data-accordion-item><button aria-expanded="false" aria-controls="duration">Question</button><div id="duration" data-accordion-panel hidden>Answer</div></div></div>`;
      const root = document.querySelector("[data-component]")!;
      const panel = root.querySelector<HTMLElement>("#duration")!;
      panel.style.setProperty("--accordion-transition-duration", duration);
      const animate = vi.fn();
      Object.defineProperty(panel, "animate", { value: animate, configurable: true });
      const manager = new AccordionManager(root);
      root.querySelector("button")!.click();
      expect(panel.hidden).toBe(false);
      root.querySelector("button")!.click();
      expect(panel.hidden).toBe(true);
      expect(animate).not.toHaveBeenCalled();
      manager.destroy();
    },
  );

  it("retargets an opening animation when the content height changes", () => {
    document.body.innerHTML = `<div data-component="accordion"><div data-accordion-item><button aria-expanded="false" aria-controls="resizing">Question</button><div id="resizing" data-accordion-panel hidden><div>Answer</div></div></div>`;
    const root = document.querySelector("[data-component]")!;
    const panel = root.querySelector<HTMLElement>("#resizing")!;
    let height = 100;
    let contentHeight = 100;
    Object.defineProperty(panel, "scrollHeight", {
      configurable: true,
      get: () => height,
    });
    Object.defineProperty(panel.firstElementChild!, "scrollHeight", {
      configurable: true,
      get: () => contentHeight,
    });
    let resize: ResizeObserverCallback | undefined;
    let scheduled: FrameRequestCallback | undefined;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      scheduled = callback;
      return 1;
    });
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: ResizeObserverCallback) {
          resize = callback;
        }
        observe() {}
        disconnect = disconnect;
      },
    );
    const animate = vi.fn(
      (_frames: Keyframe[]) =>
        ({ onfinish: null, cancel: vi.fn() }) as unknown as Animation,
    );
    Object.defineProperty(panel, "animate", { value: animate, configurable: true });
    const manager = new AccordionManager(root);
    root.querySelector("button")!.click();
    expect(animate).toHaveBeenCalledTimes(1);
    height = 200;
    contentHeight = 200;
    resize?.([], {} as ResizeObserver);
    expect(animate).toHaveBeenCalledTimes(1);
    expect(scheduled).toBeDefined();
    scheduled?.(0);
    expect(animate).toHaveBeenCalledTimes(2);
    expect(animate.mock.calls[1]?.[0]).toEqual(
      expect.arrayContaining([{ height: "200px" }]),
    );
    height = 150;
    contentHeight = 80;
    resize?.([], {} as ResizeObserver);
    scheduled?.(0);
    expect(animate.mock.calls[2]?.[0]).toEqual(
      expect.arrayContaining([{ height: "80px" }]),
    );
    manager.destroy();
    expect(disconnect).toHaveBeenCalled();
  });

  it("completes a running transition immediately when reduced motion is enabled", () => {
    document.body.innerHTML = `<div data-component="accordion"><div data-accordion-item><button aria-expanded="true" aria-controls="motion">Question</button><div id="motion" data-accordion-panel>Answer</div></div></div>`;
    const root = document.querySelector("[data-component]")!;
    const panel = root.querySelector<HTMLElement>("#motion")!;
    let onChange: ((event: MediaQueryListEvent) => void) | undefined;
    const media = {
      matches: false,
      addEventListener: vi.fn((_name, listener) => {
        onChange = listener;
      }),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("matchMedia", () => media);
    const animation = { onfinish: null, cancel: vi.fn() };
    Object.defineProperty(panel, "animate", {
      value: () => animation,
      configurable: true,
    });
    const manager = new AccordionManager(root);
    root.querySelector("button")!.click();
    expect(panel.hidden).toBe(false);
    onChange?.({ matches: true } as MediaQueryListEvent);
    expect(animation.cancel).toHaveBeenCalled();
    expect(panel.hidden).toBe(true);
    manager.destroy();
    expect(media.removeEventListener).toHaveBeenCalled();
  });
});
