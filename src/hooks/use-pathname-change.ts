"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";

// For components in the signed-in layout, which stay mounted between pages: resets their state
// when the page changes, e.g. with Back. `onChange` runs during render, so it may only set the
// calling component's own state.
export function usePathnameChange(onChange: () => void) {
  const pathname = usePathname();
  const [lastPathname, setLastPathname] = useState(pathname);

  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    onChange();
  }
}
