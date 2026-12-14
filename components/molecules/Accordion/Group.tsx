import classNames from "classnames";
import { useContext, type ReactNode } from "react";
import { RootContext } from "./Context";
import { AccordionConfigurationError, validateAccordionId } from "./index.helper";
import styles from "./index.module.scss";
import type { AccordionGroupProps } from "./type";

export default function Group({
  children,
  multiple = false,
  id,
  className,
}: AccordionGroupProps): ReactNode {
  if (!useContext(RootContext))
    throw new AccordionConfigurationError("Accordion Group requires an Accordion parent");
  validateAccordionId(id, "Group");
  return (
    <div
      id={id}
      className={classNames(styles.accordion__group, className)}
      data-accordion-group=""
      data-accordion-multiple={String(multiple)}
    >
      {children}
    </div>
  );
}
