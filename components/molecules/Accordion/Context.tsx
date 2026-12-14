import { createContext } from "react";
import type { AccordionProps } from "./type";

interface ItemContextValue {
  open: boolean;
  panelId: string;
}

export const ItemContext = createContext<ItemContextValue | null>(null);
export const RootContext = createContext(false);
export const IconContext = createContext<IconName | false>("FiChevronDown");
export const HeadingLevelContext =
  createContext<AccordionProps["headingLevel"]>(undefined);
