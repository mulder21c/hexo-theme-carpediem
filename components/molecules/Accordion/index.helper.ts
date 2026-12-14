import { Children, isValidElement, type ElementType, type ReactNode } from "react";

export class AccordionConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccordionConfigurationError";
  }
}

export function validateAccordionId(
  id: string | undefined,
  part: string,
): string | undefined {
  if (id !== undefined && (id === "" || /[\t\n\f\r ]/.test(id))) {
    throw new AccordionConfigurationError(
      `Accordion ${part} id must not be empty or contain ASCII whitespace`,
    );
  }
  return id;
}
export interface AccordionStructureParts {
  Accordion: ElementType;
  Group: ElementType;
  Item: ElementType;
  Header: ElementType;
  Panel: ElementType;
}
export function validateAccordionStructure(
  children: ReactNode,
  parts: AccordionStructureParts,
): void {
  type Props = { children?: ReactNode; defaultOpen?: boolean; multiple?: boolean };
  const rootChildren = Children.toArray(children);
  if (rootChildren.length === 0)
    throw new AccordionConfigurationError("Accordion must contain an Item or Group");

  function validateItem(child: ReactNode): boolean {
    if (!isValidElement<Props>(child) || child.type !== parts.Item) {
      throw new AccordionConfigurationError("Accordion expects an Item");
    }
    const itemChildren = Children.toArray(child.props.children);
    const [header, panel] = itemChildren;
    if (
      itemChildren.length !== 2 ||
      !isValidElement<Props>(header) ||
      header.type !== parts.Header ||
      !isValidElement<Props>(panel) ||
      panel.type !== parts.Panel
    ) {
      throw new AccordionConfigurationError(
        "Accordion Item must contain one Header followed by one Panel",
      );
    }
    for (const [parent, content] of [
      ["Header", header.props.children],
      ["Panel", panel.props.children],
    ] as const) {
      for (const nested of Children.toArray(content)) {
        if (!isValidElement(nested)) continue;
        const invalidPart = Object.entries(parts).find(
          ([, type]) => nested.type === type,
        );
        if (invalidPart) {
          throw new AccordionConfigurationError(
            `Accordion ${invalidPart[0]} cannot be a direct child of ${parent}`,
          );
        }
      }
    }
    return child.props.defaultOpen === true;
  }

  for (const child of rootChildren) {
    if (isValidElement<Props>(child) && child.type === parts.Group) {
      const groupChildren = Children.toArray(child.props.children);
      if (groupChildren.length === 0)
        throw new AccordionConfigurationError("Accordion Group must contain an Item");
      const openCount = groupChildren.filter(validateItem).length;
      if (!child.props.multiple && openCount > 1) {
        throw new AccordionConfigurationError(
          "Accordion Group cannot have multiple defaultOpen Items",
        );
      }
    } else {
      validateItem(child);
    }
  }
}
