"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { openBillingPortal, startCheckout } from "@/actions/billing";
import { Button } from "@/components/ui/button";
import { settleAction } from "@/lib/action-result";
import type { ActionResult } from "@/types/actions";

// Runs an action that returns a Stripe URL, then sends the browser there.
function useStripeRedirect() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function open(call: Promise<ActionResult<string>>, message: string) {
    setPending(true);
    const result = await settleAction(call, message);
    // Also reset on success: the Back button can restore this page as it was left.
    setPending(false);
    if (result.data) {
      window.location.assign(result.data);
      return;
    }
    toast.error(result.error);
    // The plan may have changed in another tab.
    router.refresh();
  }

  return { pending, open };
}

export function UpgradeButtons() {
  const { pending, open } = useStripeRedirect();

  function upgrade(interval: "monthly" | "yearly") {
    open(startCheckout(interval), "Couldn't start the checkout.");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" disabled={pending} onClick={() => upgrade("monthly")}>
        Get Pro monthly
      </Button>
      <Button disabled={pending} onClick={() => upgrade("yearly")}>
        Get Pro yearly
      </Button>
    </div>
  );
}

export function ManageBillingButton() {
  const { pending, open } = useStripeRedirect();

  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => open(openBillingPortal(), "Couldn't open the billing page.")}
    >
      Manage billing
    </Button>
  );
}
