import type { AccordionManagerConstructor, AccordionTarget } from "./type";

const COMPONENT_SELECTOR = '[data-component="accordion"]';
const ITEM_SELECTOR = "[data-accordion-item]";
const GROUP_SELECTOR = "[data-accordion-group]";
const PANEL_SELECTOR = "[data-accordion-panel]";
const MANAGER_CONTRACT = "carpediem.accordion-manager.v1";
const owners = new WeakMap<Element, LocalAccordionManager>();

interface BootstrapAttribute {
  element: Element;
  name: string;
  value: string;
}

interface AccordionItem {
  element: HTMLElement;
  button: HTMLButtonElement;
  panel: HTMLElement;
  group: Element | null;
  open: boolean;
  initialOpen: boolean;
  multiple: boolean;
  initialHidden: HTMLElement["hidden"];
  initialInert: string | null;
  initialAriaHidden: string | null;
  initialOverflow: string;
  initialOverflowPriority: string;
  animation: Animation | null;
  timer: ReturnType<typeof setTimeout> | null;
  observer: ResizeObserver | null;
  targetHeight: number;
  resizeFrame: number | null;
}

function panelContentHeight(panel: HTMLElement): number {
  const content = panel.firstElementChild;
  return content instanceof HTMLElement ? content.scrollHeight : panel.scrollHeight;
}

function isNavigable(button: HTMLButtonElement): boolean {
  if (button.matches(":disabled") || button.closest("[hidden], [inert]")) return false;
  const visibility = getComputedStyle(button).visibility;
  if (visibility === "hidden" || visibility === "collapse") return false;
  let element: Element | null = button;
  while (element !== null) {
    if (element instanceof HTMLDetailsElement && !element.open) {
      const summary = [...element.children].find((child) => child.tagName === "SUMMARY");
      if (!summary?.contains(button)) return false;
    }
    const style = getComputedStyle(element);
    if (style.display === "none" || style.contentVisibility === "hidden") return false;
    element = element.parentElement;
  }
  return true;
}

function readBootstrap(root: Element): AccordionItem[] {
  if (!root.matches(COMPONENT_SELECTOR)) {
    throw new Error("AccordionManager target is not an Accordion root");
  }

  const groups = Array.from(root.querySelectorAll(GROUP_SELECTOR));
  const groupOptions = new Map<Element, boolean>();
  for (const group of groups) {
    const multiple = group.getAttribute("data-accordion-multiple");
    if (group.parentElement !== root || (multiple !== "true" && multiple !== "false")) {
      throw new Error("Invalid Accordion group bootstrap");
    }
    groupOptions.set(group, multiple === "true");
  }

  const items = Array.from(root.querySelectorAll(ITEM_SELECTOR));
  if (items.length === 0) throw new Error("Accordion requires an item");

  const result = items.map((item): AccordionItem => {
    if (!(item instanceof HTMLElement)) throw new Error("Invalid Accordion item");
    const parent = item.parentElement;
    if (parent !== root && (parent === null || !groupOptions.has(parent))) {
      throw new Error("Invalid Accordion item parent");
    }
    const directChildren = Array.from(item.children);
    const buttons = directChildren.flatMap((child) => {
      if (child.matches("button[aria-controls]")) return [child];
      if (/^H[1-6]$/.test(child.tagName)) {
        return Array.from(child.children).filter((header) =>
          header.matches("button[aria-controls]"),
        );
      }
      return [];
    });
    const panels = directChildren.filter((child) => child.matches(PANEL_SELECTOR));
    const button = buttons[0];
    const panel = panels[0];
    if (
      buttons.length !== 1 ||
      panels.length !== 1 ||
      !(button instanceof HTMLButtonElement) ||
      !(panel instanceof HTMLElement) ||
      panel.id === "" ||
      button.getAttribute("aria-controls") !== panel.id
    ) {
      throw new Error("Invalid Accordion header and panel relationship");
    }
    const expanded = button.getAttribute("aria-expanded");
    if (expanded !== "true" && expanded !== "false") {
      throw new Error("Invalid Accordion expanded state");
    }
    const group = parent === root ? null : parent;
    return {
      element: item,
      button,
      panel,
      group,
      open: expanded === "true",
      initialOpen: expanded === "true",
      multiple: groupOptions.get(group!) ?? true,
      initialHidden: panel.hidden,
      initialInert: panel.getAttribute("inert"),
      initialAriaHidden: panel.getAttribute("aria-hidden"),
      initialOverflow: panel.style.getPropertyValue("overflow"),
      initialOverflowPriority: panel.style.getPropertyPriority("overflow"),
      animation: null,
      timer: null,
      observer: null,
      targetHeight: 0,
      resizeFrame: null,
    };
  });

  for (const [group, multiple] of groupOptions) {
    const groupItems = result.filter((item) => item.group === group);
    if (
      groupItems.length === 0 ||
      (!multiple && groupItems.filter((item) => item.open).length > 1)
    ) {
      throw new Error("Invalid Accordion group items");
    }
  }
  return result;
}

class LocalAccordionManager {
  static readonly accordionManagerContract = MANAGER_CONTRACT;

  private items: AccordionItem[] = [];
  private root: Element | null = null;
  private bootstrap: BootstrapAttribute[] = [];
  private destroyed = false;
  private listeners: Array<() => void> = [];
  private reducedMotion = false;

  constructor(target?: AccordionTarget) {
    this.initialize(target);
  }

  initialize(target?: AccordionTarget): void {
    if (this.destroyed) throw new Error("AccordionManager has been destroyed");
    if (typeof document === "undefined") return;

    let root: Element;
    if (target === undefined || target === COMPONENT_SELECTOR) {
      const roots = document.querySelectorAll(COMPONENT_SELECTOR);
      if (roots.length !== 1 || roots[0] === undefined) {
        throw new Error("AccordionManager requires exactly one matching root");
      }
      root = roots[0];
    } else if (typeof target === "string") {
      const id = target.startsWith("#") ? target.slice(1) : target;
      const found = id === "" ? null : document.getElementById(id);
      if (found === null) {
        throw new Error("AccordionManager root was not found");
      }
      root = found;
    } else if (target instanceof Element) {
      root = target;
    } else {
      throw new Error("AccordionManager target must be an Element or ID");
    }

    if (this.root === root) return;
    if (this.root !== null) throw new Error("AccordionManager already owns a root");
    if (owners.has(root)) throw new Error("Accordion root already has a manager");

    this.items = readBootstrap(root);
    const bootstrap: BootstrapAttribute[] = [];
    const remember = (element: Element | null, name: string): void => {
      const value = element?.getAttribute(name);
      if (element !== null && value !== null && value !== undefined) {
        bootstrap.push({ element, name, value });
      }
    };
    remember(root, "data-component");
    for (const item of this.items) {
      remember(item.button.closest(ITEM_SELECTOR), "data-accordion-item");
      remember(item.panel, "data-accordion-panel");
      remember(item.element, "data-accordion-position");
    }
    for (const group of root.querySelectorAll(GROUP_SELECTOR)) {
      remember(group, "data-accordion-group");
      remember(group, "data-accordion-multiple");
    }
    this.bootstrap = bootstrap;
    this.root = root;
    owners.set(root, this);
    try {
      const view = root.ownerDocument.defaultView;
      const onPageShow = (event: PageTransitionEvent): void => {
        if (!event.persisted) return;
        for (const item of this.items) {
          this.cancelAnimation(item);
          this.finishAnimation(item);
        }
      };
      view?.addEventListener("pageshow", onPageShow);
      if (view)
        this.listeners.push(() => view.removeEventListener("pageshow", onPageShow));
      const motion = view?.matchMedia?.("(prefers-reduced-motion: reduce)");
      if (motion) {
        this.reducedMotion = motion.matches;
        const onMotionChange = (event: MediaQueryListEvent): void => {
          this.reducedMotion = event.matches;
          if (!event.matches) return;
          for (const item of this.items) {
            this.cancelAnimation(item);
            this.finishAnimation(item);
          }
        };
        motion.addEventListener("change", onMotionChange);
        this.listeners.push(() => motion.removeEventListener("change", onMotionChange));
      }
      for (const item of this.items) {
        const onClick = (): void => {
          const nextOpen = !item.open;
          if (nextOpen && item.group !== null && !item.multiple) {
            for (const other of this.items) {
              if (other !== item && other.group === item.group && other.open) {
                this.setOpen(other, false);
              }
            }
          }
          this.setOpen(item, nextOpen);
        };
        const onKeyDown = (event: KeyboardEvent): void => this.navigate(item, event);
        item.button.addEventListener("click", onClick);
        this.listeners.push(() => item.button.removeEventListener("click", onClick));
        item.button.addEventListener("keydown", onKeyDown);
        this.listeners.push(() => item.button.removeEventListener("keydown", onKeyDown));
      }
      for (const { element, name } of bootstrap) element.removeAttribute(name);
    } catch (error) {
      for (const release of this.listeners) release();
      for (const { element, name, value } of bootstrap) {
        if (!element.hasAttribute(name)) element.setAttribute(name, value);
      }
      owners.delete(root);
      this.items = [];
      this.bootstrap = [];
      this.listeners = [];
      this.root = null;
      this.reducedMotion = false;
      throw error;
    }
  }

  private navigate(item: AccordionItem, event: KeyboardEvent): void {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const candidates = this.items.filter(({ button }) => isNavigable(button));
    if (candidates.length === 0) return;
    const index = candidates.indexOf(item);
    let target = index;
    if (event.key === "Home") target = 0;
    if (event.key === "End") target = candidates.length - 1;
    if (event.key === "ArrowUp")
      target = (index + candidates.length - 1) % candidates.length;
    if (event.key === "ArrowDown") target = (index + 1) % candidates.length;
    candidates[target]?.button.focus();
  }

  private setOpen(item: AccordionItem, open: boolean): void {
    if (!open && item.panel.contains(document.activeElement)) {
      item.button.focus();
    }
    const startHeight = item.panel.hidden ? 0 : item.panel.getBoundingClientRect().height;
    this.cancelAnimation(item);
    item.open = open;
    item.button.setAttribute("aria-expanded", String(open));
    if (open) {
      item.panel.hidden = false;
      this.restoreAttribute(item.panel, "inert", item.initialInert);
      this.restoreAttribute(item.panel, "aria-hidden", item.initialAriaHidden);
    } else {
      item.panel.setAttribute("inert", "");
      item.panel.setAttribute("aria-hidden", "true");
    }

    const view = item.panel.ownerDocument.defaultView;
    if (this.reducedMotion || typeof item.panel.animate !== "function" || view === null) {
      this.finishAnimation(item);
      return;
    }
    const style = view.getComputedStyle(item.panel);
    const rootStyle = this.root ? view.getComputedStyle(this.root) : style;
    const durationText = (
      style.getPropertyValue("--accordion-transition-duration") ||
      rootStyle.getPropertyValue("--accordion-transition-duration") ||
      "200ms"
    ).trim();
    const durationMatch = /^(\d*\.?\d+)(ms|s)$/.exec(durationText);
    const duration = durationMatch
      ? Number(durationMatch[1]) * (durationMatch[2] === "s" ? 1000 : 1)
      : 0;
    const easing = (
      style.getPropertyValue("--accordion-transition-easing") ||
      rootStyle.getPropertyValue("--accordion-transition-easing") ||
      "ease-out"
    ).trim();
    if (!Number.isFinite(duration) || duration <= 0) {
      this.finishAnimation(item);
      return;
    }
    item.panel.style.setProperty("overflow", "hidden");
    try {
      item.targetHeight = open ? panelContentHeight(item.panel) : 0;
      const animation = item.panel.animate(
        [{ height: `${startHeight}px` }, { height: `${item.targetHeight}px` }],
        { duration, easing, fill: "forwards" },
      );
      item.animation = animation;
      const finish = (): void => {
        if (item.animation !== animation) return;
        this.cancelAnimation(item);
        this.finishAnimation(item);
      };
      animation.onfinish = finish;
      item.timer = setTimeout(finish, duration + 100);
      if (open && typeof view.ResizeObserver === "function") {
        item.observer = new view.ResizeObserver(() => {
          if (item.resizeFrame !== null) return;
          item.resizeFrame = view.requestAnimationFrame(() => {
            item.resizeFrame = null;
            if (
              item.open &&
              item.animation &&
              panelContentHeight(item.panel) !== item.targetHeight
            ) {
              this.setOpen(item, true);
            }
          });
        });
        item.observer.observe(item.panel.firstElementChild ?? item.panel);
      }
    } catch {
      this.cancelAnimation(item);
      this.finishAnimation(item);
    }
  }

  private restoreAttribute(element: Element, name: string, value: string | null): void {
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }

  private cancelAnimation(item: AccordionItem): void {
    const animation = item.animation;
    item.animation = null;
    if (item.timer !== null) clearTimeout(item.timer);
    item.timer = null;
    item.observer?.disconnect();
    item.observer = null;
    if (item.resizeFrame !== null) {
      item.panel.ownerDocument.defaultView?.cancelAnimationFrame(item.resizeFrame);
      item.resizeFrame = null;
    }
    animation?.cancel();
  }

  private finishAnimation(item: AccordionItem): void {
    item.panel.hidden = !item.open;
    if (item.initialOverflow) {
      item.panel.style.setProperty(
        "overflow",
        item.initialOverflow,
        item.initialOverflowPriority,
      );
    } else item.panel.style.removeProperty("overflow");
  }

  destroy(): void {
    if (this.destroyed) return;
    for (const release of this.listeners) release();
    for (const item of this.items) {
      this.cancelAnimation(item);
      this.finishAnimation(item);
      item.button.setAttribute("aria-expanded", String(item.initialOpen));
      item.panel.hidden = item.initialHidden;
      this.restoreAttribute(item.panel, "inert", item.initialInert);
      this.restoreAttribute(item.panel, "aria-hidden", item.initialAriaHidden);
    }
    for (const { element, name, value } of this.bootstrap) {
      element.setAttribute(name, value);
    }
    if (this.root !== null) owners.delete(this.root);
    this.items = [];
    this.bootstrap = [];
    this.listeners = [];
    this.root = null;
    this.destroyed = true;
  }
}

let selectedManager: AccordionManagerConstructor = LocalAccordionManager;
if (typeof window !== "undefined") {
  const existing = window.AccordionManager;
  if (existing === undefined) {
    window.AccordionManager = LocalAccordionManager;
  } else if (
    typeof existing === "function" &&
    existing.accordionManagerContract === MANAGER_CONTRACT &&
    typeof existing.prototype.initialize === "function" &&
    typeof existing.prototype.destroy === "function"
  ) {
    selectedManager = existing;
  } else {
    console.warn("AccordionManager global is incompatible; preserving existing value");
  }
}

export const AccordionManager = selectedManager;
