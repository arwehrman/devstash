import type Stripe from "stripe";

import { prisma } from "@/lib/prisma";
import { getBillingConfig, type BillingConfig } from "@/lib/stripe";
import type { BillingInterval } from "@/lib/validations/billing";

// A problem the user can act on; actions show its message instead of a generic error.
export class BillingError extends Error {}

const NOT_AVAILABLE_ERROR = "Billing isn't available yet. Please check back later.";
const ALREADY_SUBSCRIBED_ERROR = "You already have a subscription.";

// past_due keeps Pro while Stripe retries a failed payment.
const PRO_STATUSES = new Set<string>(["active", "trialing", "past_due"]);
// These still exist but don't give Pro. They can be fixed in the portal, so they also
// block a second subscription.
const SUSPENDED_STATUSES = new Set<string>(["unpaid", "paused"]);

const SUBSCRIPTION_EVENTS = new Set<string>([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
]);

// Longer than a Stripe request with its one retry.
const SYNC_TIMEOUT_MS = 20_000;

function requireBillingConfig(): BillingConfig {
  const config = getBillingConfig();
  if (!config) throw new BillingError(NOT_AVAILABLE_ERROR);
  return config;
}

function getSettingsUrl(checkout?: "success" | "canceled"): string {
  const baseUrl = process.env.APP_URL;
  if (!baseUrl) throw new Error("APP_URL is not set");
  const url = new URL("/settings", baseUrl);
  if (checkout) url.searchParams.set("checkout", checkout);
  return url.toString();
}

// The customer's subscription, preferring one that gives Pro. Null when there's none, or only
// ended or never-paid ones.
async function findSubscription(stripe: Stripe, customerId: string) {
  // Without a status filter, Stripe leaves out canceled subscriptions.
  const { data } = await stripe.subscriptions.list({ customer: customerId, limit: 100 });
  return (
    data.find(({ status }) => PRO_STATUSES.has(status)) ??
    data.find(({ status }) => SUSPENDED_STATUSES.has(status)) ??
    null
  );
}

async function expireOpenCheckouts(stripe: Stripe, customerId: string) {
  const { data } = await stripe.checkout.sessions.list({
    customer: customerId,
    status: "open",
    limit: 100,
  });
  for (const session of data) await stripe.checkout.sessions.expire(session.id);
}

async function createCustomer(stripe: Stripe, userId: string, email: string): Promise<string> {
  // The idempotency key makes two requests at once get the same customer.
  const customer = await stripe.customers.create(
    { email, metadata: { userId } },
    { idempotencyKey: `create-customer-${userId}` }
  );
  await prisma.user.update({ where: { id: userId }, data: { stripeCustomerId: customer.id } });
  return customer.id;
}

// Returns the URL of a Stripe Checkout page, or null when the account no longer exists.
export async function createCheckoutUrl(
  userId: string,
  interval: BillingInterval
): Promise<string | null> {
  const { stripe, prices } = requireBillingConfig();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, isPro: true, stripeCustomerId: true },
  });
  if (!user) return null;
  if (user.isPro) throw new BillingError(ALREADY_SUBSCRIBED_ERROR);

  const customerId = user.stripeCustomerId ?? (await createCustomer(stripe, userId, user.email));

  // Asks Stripe too, because the webhook for a finished checkout may not have arrived yet.
  if (await findSubscription(stripe, customerId)) {
    await syncSubscription(customerId);
    throw new BillingError(ALREADY_SUBSCRIBED_ERROR);
  }
  // A checkout left open in another tab could otherwise be paid as well.
  await expireOpenCheckouts(stripe, customerId);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: userId,
    line_items: [{ price: prices[interval], quantity: 1 }],
    success_url: getSettingsUrl("success"),
    cancel_url: getSettingsUrl("canceled"),
  });
  if (!session.url) throw new Error("Stripe returned a checkout session without a URL");
  return session.url;
}

// Returns the URL of the Stripe customer portal, or null when the account no longer exists.
export async function createPortalUrl(userId: string): Promise<string | null> {
  const { stripe } = requireBillingConfig();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { stripeCustomerId: true },
  });
  if (!user) return null;
  if (!user.stripeCustomerId) throw new BillingError("You don't have a subscription to manage.");

  const session = await stripe.billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: getSettingsUrl(),
  });
  return session.url;
}

// Stops all billing for a customer whose account is being deleted. Throws when it can't.
export async function cancelBilling(customerId: string) {
  const { stripe } = requireBillingConfig();
  // Checkouts first, so none can be paid after the subscriptions are listed.
  await expireOpenCheckouts(stripe, customerId);
  const { data } = await stripe.subscriptions.list({ customer: customerId, limit: 100 });
  for (const { id, status } of data) {
    if (status !== "incomplete_expired") await stripe.subscriptions.cancel(id);
  }
}

// Copies the customer's current subscription from Stripe to their user. It reads the current
// state rather than an event's, so repeated or out-of-order events all end at the same result.
export async function syncSubscription(customerId: string) {
  const { stripe } = requireBillingConfig();

  await prisma.$transaction(
    async (tx) => {
      // The row lock makes syncs for one user take turns. Without it, a slow one could
      // overwrite a newer state with what it read earlier.
      const users = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "User" WHERE "stripeCustomerId" = ${customerId} FOR UPDATE
      `;
      // No user: the account was deleted.
      if (users.length === 0) return;

      const subscription = await findSubscription(stripe, customerId);
      await tx.user.update({
        where: { id: users[0].id },
        data: {
          isPro: subscription !== null && PRO_STATUSES.has(subscription.status),
          stripeSubscriptionId: subscription?.id ?? null,
        },
      });
    },
    { timeout: SYNC_TIMEOUT_MS }
  );
}

export async function handleStripeEvent(event: Stripe.Event) {
  if (!SUBSCRIPTION_EVENTS.has(event.type)) return;

  // Every event in the set is about a checkout session or a subscription.
  const { customer } = event.data.object as Stripe.Checkout.Session | Stripe.Subscription;
  const customerId = typeof customer === "string" ? customer : customer?.id;
  if (customerId) await syncSubscription(customerId);
}
