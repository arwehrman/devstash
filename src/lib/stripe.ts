import Stripe from "stripe";

import type { BillingInterval } from "@/lib/validations/billing";

export interface BillingConfig {
  stripe: Stripe;
  webhookSecret: string;
  prices: Record<BillingInterval, string>;
}

// Short enough to finish inside the webhook's database transaction (see syncSubscription).
const STRIPE_TIMEOUT_MS = 8000;

let config: BillingConfig | null = null;

// Null when a Stripe variable is missing or still a placeholder. Real values have fixed
// prefixes, so placeholder text like "your_stripe_secret_key_here" counts as not set.
export function getBillingConfig(): BillingConfig | null {
  if (config) return config;

  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const monthly = process.env.STRIPE_PRICE_ID_MONTHLY;
  const yearly = process.env.STRIPE_PRICE_ID_YEARLY;
  // rk_ is a restricted key.
  if (!secretKey?.startsWith("sk_") && !secretKey?.startsWith("rk_")) return null;
  if (!webhookSecret?.startsWith("whsec_")) return null;
  if (!monthly?.startsWith("price_") || !yearly?.startsWith("price_")) return null;

  config = {
    stripe: new Stripe(secretKey, { timeout: STRIPE_TIMEOUT_MS, maxNetworkRetries: 1 }),
    webhookSecret,
    prices: { monthly, yearly },
  };
  return config;
}
