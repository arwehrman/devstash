import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";

interface PlanLimitNoticeProps {
  message: string;
  // Closes the dialog when following the link.
  onNavigate: () => void;
}

// Replaces a create dialog's form when the Free plan's limit is reached.
export function PlanLimitNotice({ message, onNavigate }: PlanLimitNoticeProps) {
  return (
    <div className="flex flex-col gap-5">
      <p className="rounded-md border px-3 py-2 text-sm">{message}</p>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>Close</DialogClose>
        <Link href="/settings" onClick={onNavigate} className={buttonVariants()}>
          Upgrade to Pro
        </Link>
      </DialogFooter>
    </div>
  );
}
