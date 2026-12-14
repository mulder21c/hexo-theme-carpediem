import type { ReactNode } from "react";
import classNames from "classnames";
import { HeadingLevelContext, IconContext, RootContext } from "./Context";
import Group from "./Group";
import Header from "./Header";
import { validateAccordionId, validateAccordionStructure } from "./index.helper";
import styles from "./index.module.scss";
import Item from "./Item";
import Panel from "./Panel";
import type { AccordionProps } from "./type";

function AccordionRoot({
  children,
  headingLevel,
  id,
  className,
  icon = "FiChevronDown",
  size = "medium",
  variant = "divided",
}: AccordionProps): ReactNode {
  validateAccordionId(id, "root");
  validateAccordionStructure(children, {
    Accordion: AccordionRoot,
    Group,
    Item,
    Header,
    Panel,
  });
  return (
    <RootContext.Provider value>
      <HeadingLevelContext.Provider value={headingLevel}>
        <IconContext.Provider value={icon}>
          <div
            id={id}
            className={classNames(
              styles.accordion,
              styles[`accordion--${size}`],
              styles[`accordion--${variant}`],
              className,
            )}
            data-component="accordion"
          >
            {children}
          </div>
        </IconContext.Provider>
      </HeadingLevelContext.Provider>
    </RootContext.Provider>
  );
}

const Accordion = Object.assign(AccordionRoot, { Group, Item, Header, Panel });

export default Accordion;
