import { icons } from "./icons";
import type { IconProps } from "./type";

const DEFAULT_ICON_SIZE = 24;

function Icon({ icon, size = DEFAULT_ICON_SIZE, ...props }: IconProps) {
  const SelectedIcon = icons[icon];

  if (!SelectedIcon) {
    return null;
  }

  return <SelectedIcon size={size} {...props} />;
}

export default Icon;
