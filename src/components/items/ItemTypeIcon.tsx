import { createElement } from "react";

import { getItemTypeIcon } from "@/lib/item-type-icons";

interface ItemTypeIconProps {
  // Lucide icon name stored on the item type.
  icon: string | null | undefined;
  color?: string | null;
  className?: string;
  // Names the icon for screen readers; without it the icon is decorative.
  label?: string;
}

// An item type's icon in the type's color. createElement (rather than assigning the
// looked-up icon to a variable and rendering it) satisfies react-hooks/static-components.
export function ItemTypeIcon({ icon, color, className, label }: ItemTypeIconProps) {
  return createElement(getItemTypeIcon(icon), {
    className,
    style: { color: color ?? undefined },
    ...(label ? { "aria-label": label } : { "aria-hidden": true }),
  });
}
