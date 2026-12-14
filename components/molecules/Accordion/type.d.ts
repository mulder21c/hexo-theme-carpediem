import type { ReactNode } from "react";
import type { HeadingProps } from "@components/atoms/Heading/type";

export interface AccordionChildrenProps {
  /**
   * Content of this accordion part. The root accepts Items and Groups; a Group
   * accepts Items; and an Item requires one Header followed by one Panel.
   */
  children?: ReactNode;
  /**
   * Optional HTML ID. If provided, it must be non-empty, contain no ASCII
   * whitespace, and be unique across the page.
   */
  id?: string;
  /**
   * Additional CSS class for this part. For a Panel, it styles the content wrapper.
   */
  className?: string;
}

export interface AccordionProps extends AccordionChildrenProps {
  /**
   * Heading level (1–6) used to wrap every header button. Omit to render the
   * buttons without heading wrappers.
   */
  headingLevel?: HeadingProps["level"];
  /**
   * Icon used by all headers unless overridden on a Header. Set to `false` to
   * hide it; an individual Header may still provide its own icon.
   * @default "FiChevronDown"
   */
  icon?: IconName | false;
  /**
   * Visual size applied to all items.
   * @default "medium"
   */
  size?: "small" | "medium" | "large";
  /**
   * Visual style for all items: separators, outlines, or filled headers.
   * @default "divided"
   */
  variant?: "outlined" | "divided" | "filled";
}

export interface AccordionHeaderProps extends AccordionChildrenProps {
  /**
   * Overrides the root icon for this header. Set to `false` to hide it; omit to
   * inherit the root icon.
   */
  icon?: IconName | false;
}

export interface AccordionItemProps extends AccordionChildrenProps {
  /**
   * Renders this item open initially. A single-open Group can contain at most
   * one initially open item.
   * @default false
   */
  defaultOpen?: boolean;
}

export interface AccordionGroupProps extends AccordionChildrenProps {
  /**
   * Allows multiple items in this Group to remain open. When `false`, opening
   * one item closes the other open item in the Group.
   * @default false
   */
  multiple?: boolean;
}

export interface AccordionPanelProps extends AccordionChildrenProps {
  /**
   * HTML ID referenced by the corresponding header. If omitted, an ID is
   * generated; an explicit ID must be non-empty, contain no ASCII whitespace,
   * and be unique across the page.
   */
  id?: string;
  /** Additional CSS class for the panel content wrapper. */
  className?: string;
}

/** A component element, its ID, or the default accordion selector. */
export type AccordionTarget = Element | string;

export interface AccordionManagerInstance {
  /**
   * Initializes one root. If omitted, exactly one uninitialized accordion must
   * match the default selector.
   */
  initialize(target?: AccordionTarget): void;
  /** Releases resources and restores the root's initial state and bootstrap attributes. */
  destroy(): void;
}

export interface AccordionManagerConstructor {
  /** Creates a manager and initializes the specified accordion root. */
  new (target?: AccordionTarget): AccordionManagerInstance;
  /** Identifies compatible AccordionManager implementations. */
  readonly accordionManagerContract: string;
}

declare global {
  interface Window {
    AccordionManager?: AccordionManagerConstructor;
  }
}
