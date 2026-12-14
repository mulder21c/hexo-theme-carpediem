import classNames from "classnames";
import { useContext, type ReactNode } from "react";
import { ItemContext } from "./Context";
import { AccordionConfigurationError, validateAccordionId } from "./index.helper";
import styles from "./index.module.scss";
import type { AccordionPanelProps } from "./type";

export default function Panel({
  children,
  className,
  id,
}: AccordionPanelProps): ReactNode {
  const item = useContext(ItemContext);
  if (!item)
    throw new AccordionConfigurationError("Accordion Panel requires an Item parent");
  validateAccordionId(id, "Panel");
  const { open, panelId } = item;
  return (
    <div
      id={panelId}
      className={styles.accordion__panel}
      data-accordion-panel=""
      hidden={!open}
    >
      <div className={classNames(styles.accordion__panelContent, className)}>
        {children}
      </div>
    </div>
  );
}
