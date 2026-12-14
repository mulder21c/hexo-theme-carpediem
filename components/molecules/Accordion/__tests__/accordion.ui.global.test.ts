import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("AccordionManager global exposure", () => {
  beforeEach(() => {
    vi.resetModules();
    Reflect.deleteProperty(window, "AccordionManager");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(window, "AccordionManager");
  });

  it("exposes the class without creating a default manager", async () => {
    const query = vi.spyOn(document, "querySelectorAll");
    const module = await import("../accordion.ui");

    expect(Reflect.get(window, "AccordionManager")).toBe(module.AccordionManager);
    expect(query).not.toHaveBeenCalled();
  });

  it("reuses a compatible class already exposed by another module evaluation", async () => {
    const first = await import("../accordion.ui");
    vi.resetModules();
    const second = await import("../accordion.ui");

    expect(second.AccordionManager).toBe(first.AccordionManager);
    expect(Reflect.get(window, "AccordionManager")).toBe(first.AccordionManager);
  });

  it("preserves an incompatible global and warns", async () => {
    const incompatible = { existing: true };
    Reflect.set(window, "AccordionManager", incompatible);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const module = await import("../accordion.ui");

    expect(Reflect.get(window, "AccordionManager")).toBe(incompatible);
    expect(module.AccordionManager).not.toBe(incompatible);
    expect(warn).toHaveBeenCalled();
  });
});
