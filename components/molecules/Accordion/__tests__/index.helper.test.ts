import { createElement, Fragment, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { validateAccordionId, validateAccordionStructure } from "../index.helper";

interface PartProps {
  children?: ReactNode;
  defaultOpen?: boolean;
  multiple?: boolean;
}

const Accordion = (_props: PartProps) => null;
const Group = (_props: PartProps) => null;
const Item = (_props: PartProps) => null;
const Header = (_props: PartProps) => null;
const Panel = (_props: PartProps) => null;
const parts = { Accordion, Group, Item, Header, Panel };
const header = () => createElement(Header, null, "Question");
const panel = (children?: ReactNode) => createElement(Panel, null, children);
const item = (children: ReactNode, defaultOpen = false) =>
  createElement(Item, { defaultOpen }, children);

describe("Accordion ID validation", () => {
  it("allows an omitted ID and preserves valid values exactly", () => {
    expect(validateAccordionId(undefined, "Panel")).toBeUndefined();
    expect(validateAccordionId("panel:part.1", "Panel")).toBe("panel:part.1");
    expect(validateAccordionId("a\u00a0b", "Panel")).toBe("a\u00a0b");
    expect(validateAccordionId("a\u000bb", "Panel")).toBe("a\u000bb");
  });

  it.each(["", " ", "a b", "a\tb", "a\nb", "a\fb", "a\rb"])(
    "rejects an empty ID or ASCII whitespace in %j",
    (id) => {
      expect(() => validateAccordionId(id, "Panel")).toThrow(/Accordion.*Panel.*id/i);
    },
  );
});

describe("Accordion structure validation", () => {
  it("accepts a single item, arrays, ignored values, and empty panel content", () => {
    const first = item([null, false, header(), undefined, panel()]);
    const second = item([header(), panel("Answer")], true);
    expect(() => validateAccordionStructure([first], parts)).not.toThrow();
    expect(() =>
      validateAccordionStructure(
        [
          false,
          [first, null],
          createElement(Group, { multiple: true }, [second, second]),
        ],
        parts,
      ),
    ).not.toThrow();
  });

  it.each([
    ["empty root", []],
    ["empty group", [createElement(Group, null, null)]],
    [
      "nested group",
      [createElement(Group, null, createElement(Group, null, item([header(), panel()])))],
    ],
    ["root text", [item([header(), panel()]), "text"]],
    ["root number", [item([header(), panel()]), 0]],
    ["root wrapper", [createElement("div", null, item([header(), panel()]))]],
    ["root fragment", [createElement(Fragment, null, item([header(), panel()]))]],
    ["item without header", [item([panel()])]],
    ["item without panel", [item([header()])]],
    ["duplicate header", [item([header(), header(), panel()])]],
    ["duplicate panel", [item([header(), panel(), panel()])]],
    ["reversed parts", [item([panel(), header()])]],
    ["unexpected item child", [item([header(), "text", panel()])]],
    ["nested accordion", [item([header(), panel(createElement(Accordion, null))])]],
    ["group in panel", [item([header(), panel(createElement(Group, null))])]],
    ["item in panel", [item([header(), panel(createElement(Item, null))])]],
    ["header in panel", [item([header(), panel(createElement(Header, null))])]],
    [
      "panel in header",
      [item([createElement(Header, null, createElement(Panel, null)), panel()])],
    ],
    [
      "multiple defaults in single group",
      [
        createElement(Group, null, [
          item([header(), panel()], true),
          item([header(), panel()], true),
        ]),
      ],
    ],
  ])("rejects %s", (_name, children) => {
    expect(() => validateAccordionStructure(children, parts)).toThrow(/Accordion/);
  });

  it("leaves nesting through other panel content to the content author", () => {
    const nested = panel(createElement("div", null, createElement(Accordion, null)));
    expect(() =>
      validateAccordionStructure([item([header(), nested])], parts),
    ).not.toThrow();
  });
});
