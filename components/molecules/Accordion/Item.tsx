import classNames from "classnames";
import { Children, isValidElement, useContext, useId, type ReactNode } from "react";
import { ItemContext, RootContext } from "./Context";
import { AccordionConfigurationError, validateAccordionId } from "./index.helper";
import styles from "./index.module.scss";
import Panel from "./Panel";
import type { AccordionItemProps, AccordionPanelProps } from "./type";

export default function Item({
  children,
  defaultOpen = false,
  id,
  className,
}: AccordionItemProps): ReactNode {
  if (!useContext(RootContext))
    throw new AccordionConfigurationError(
      "Accordion Item requires an Accordion or Group parent",
    );
  validateAccordionId(id, "Item");
  const generatedId = useId();
  const panel = Children.toArray(children).find(
    (child) => isValidElement<AccordionPanelProps>(child) && child.type === Panel,
  );
  const panelId =
    (isValidElement<AccordionPanelProps>(panel) ? panel.props.id : undefined) ??
    `accordion-${generatedId}`;
  return (
    <ItemContext.Provider value={{ open: defaultOpen, panelId }}>
      <div
        id={id}
        className={classNames(styles.accordion__item, className)}
        data-accordion-item=""
      >
        {children}
      </div>
    </ItemContext.Provider>
  );
}
