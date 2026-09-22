import type { IconBaseProps } from "react-icons";

export interface IconProps extends IconBaseProps {
  /**
   * Registered react-icons export name.
   * @example
   * <Icon name="FiSearch" />
   */
  icon: IconName;
}
