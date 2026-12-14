import type {
  AccordionGroupProps,
  AccordionHeaderProps,
  AccordionItemProps,
  AccordionManagerConstructor,
  AccordionPanelProps,
  AccordionProps,
} from "../type";

describe("Accordion public types", () => {
  it("accepts documented props for each part", () => {
    const root = {
      id: "root",
      className: "root",
      headingLevel: 3,
      icon: "FiPlus",
    } satisfies AccordionProps;
    const group = {
      id: "group",
      className: "group",
      multiple: true,
    } satisfies AccordionGroupProps;
    const item = {
      id: "item",
      className: "item",
      defaultOpen: true,
    } satisfies AccordionItemProps;
    const header = {
      id: "header",
      className: "header",
      icon: false,
      children: "Question",
    } satisfies AccordionHeaderProps;
    const panel = {
      id: "panel",
      className: "panel",
      children: "Answer",
    } satisfies AccordionPanelProps;
    expectTypeOf(root).toMatchTypeOf<AccordionProps>();
    expectTypeOf(group).toMatchTypeOf<AccordionGroupProps>();
    expectTypeOf(item).toMatchTypeOf<AccordionItemProps>();
    expectTypeOf(header).toMatchTypeOf<AccordionHeaderProps>();
    expectTypeOf(panel).toMatchTypeOf<AccordionPanelProps>();
    expectTypeOf(window.AccordionManager).toEqualTypeOf<
      AccordionManagerConstructor | undefined
    >();
  });

  it("rejects unsupported prop values and placement", () => {
    const badIcon: AccordionProps = {
      // @ts-expect-error Icons must be registered names or false.
      icon: "UnknownIcon",
    };
    const badGroup: AccordionGroupProps = {
      // @ts-expect-error A group's multiple setting is boolean.
      multiple: "true",
    };
    const badHeader: AccordionHeaderProps = {
      // @ts-expect-error Heading level is configured on the root.
      headingLevel: 2,
    };
    expectTypeOf(badIcon).toMatchTypeOf<AccordionProps>();
    expectTypeOf(badGroup).toMatchTypeOf<AccordionGroupProps>();
    expectTypeOf(badHeader).toMatchTypeOf<AccordionHeaderProps>();
  });
});
