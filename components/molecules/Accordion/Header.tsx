import Icon from "@components/atoms/Icon";
import classNames from "classnames";
import { useContext, type ReactNode } from "react";
import { HeadingLevelContext, IconContext, ItemContext } from "./Context";
import { AccordionConfigurationError, validateAccordionId } from "./index.helper";
import styles from "./index.module.scss";
import type { AccordionHeaderProps } from "./type";

export default function Header({
  children,
  id,
  className,
  icon,
}: AccordionHeaderProps): ReactNode {
  const item = useContext(ItemContext);
  const headingLevel = useContext(HeadingLevelContext);
  const commonIcon = useContext(IconContext);
  if (!item)
    throw new AccordionConfigurationError("Accordion Header requires an Item parent");
  validateAccordionId(id, "Header");
  const { open, panelId } = item;
  const resolvedIcon = icon ?? commonIcon;
  const button = (
    <button
      id={id}
      className={classNames(styles.accordion__header, className)}
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
    >
      <span className={styles.accordion__headerContent}>{children}</span>
      {resolvedIcon !== false && (
        <Icon
          className={styles.accordion__icon}
          icon={resolvedIcon}
          size="1em"
          aria-hidden="true"
        />
      )}
    </button>
  );
  if (headingLevel === undefined) return button;
  const HeadingTag = `h${headingLevel}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  return <HeadingTag className={styles.accordion__heading}>{button}</HeadingTag>;
}
