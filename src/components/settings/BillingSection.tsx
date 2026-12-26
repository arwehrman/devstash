import { FormMessage } from "@/components/auth/FormMessage";
import { ManageBillingButton, UpgradeButtons } from "@/components/settings/BillingButtons";
import { Badge } from "@/components/ui/badge";
import { FREE_COLLECTION_LIMIT, FREE_ITEM_LIMIT } from "@/lib/plan-limits";

interface BillingSectionProps {
  isPro: boolean;
  hasStripeCustomer: boolean;
  hasSubscription: boolean;
  itemCount: number;
  collectionCount: number;
  // The ?checkout= value Stripe's page returns with. It only picks a message; the webhook
  // is what changes the plan.
  checkout: string | string[] | undefined;
}

export function BillingSection({
  isPro,
  hasStripeCustomer,
  hasSubscription,
  itemCount,
  collectionCount,
  checkout,
}: BillingSectionProps) {
  const canUpgrade = !isPro && !hasSubscription;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">Billing</h2>
      {checkout === "success" && (
        <FormMessage variant="success">
          {isPro
            ? "Thanks for upgrading. You're on Pro."
            : "Thanks! Your plan changes to Pro once Stripe confirms the payment, usually within a few seconds. Reload the page to check."}
        </FormMessage>
      )}
      {checkout === "canceled" && canUpgrade && (
        <p role="status" className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
          Checkout canceled. You weren&apos;t charged.
        </p>
      )}
      <div className="divide-y rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div>
            <p className="flex items-center gap-2 font-medium">
              Current plan
              <Badge variant={isPro ? "default" : "outline"}>{isPro ? "Pro" : "Free"}</Badge>
            </p>
            <p className="text-sm text-muted-foreground">
              {getPlanDescription(isPro, hasSubscription)}
            </p>
            {!isPro && (
              <p className="text-sm text-muted-foreground">
                Used: {itemCount} of {FREE_ITEM_LIMIT} items, {collectionCount} of{" "}
                {FREE_COLLECTION_LIMIT} collections
              </p>
            )}
          </div>
          {!canUpgrade && hasStripeCustomer && <ManageBillingButton />}
        </div>
        {canUpgrade && (
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <p className="font-medium">Upgrade to Pro</p>
              <p className="text-sm text-muted-foreground">
                $8 per month, or $72 per year (save 25%).
              </p>
            </div>
            <UpgradeButtons />
          </div>
        )}
      </div>
    </section>
  );
}

function getPlanDescription(isPro: boolean, hasSubscription: boolean): string {
  if (isPro) return "Change or cancel your plan at any time.";
  if (hasSubscription) return "Your subscription is on hold. Check your payment details.";
  return "$0. Free for as long as you like.";
}
