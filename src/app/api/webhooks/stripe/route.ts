import type Stripe from "stripe";

import { handleStripeEvent } from "@/lib/billing";
import { getBillingConfig } from "@/lib/stripe";

function errorResponse(error: string, status: number) {
  return Response.json({ success: false, data: null, error }, { status });
}

// Called by Stripe, so there's no session; the signature proves who sent it.
export async function POST(request: Request) {
  const config = getBillingConfig();
  if (!config) return errorResponse("Billing is not configured", 503);

  const signature = request.headers.get("stripe-signature");
  if (!signature) return errorResponse("Missing signature", 400);

  let event: Stripe.Event;
  try {
    // The signature covers the exact bytes sent, so the body can't be parsed first.
    event = config.stripe.webhooks.constructEvent(
      await request.text(),
      signature,
      config.webhookSecret
    );
  } catch {
    return errorResponse("Invalid signature", 400);
  }

  try {
    await handleStripeEvent(event);
  } catch (error) {
    console.error(`Stripe webhook failed (${event.type}):`, error);
    // Stripe retries failed deliveries.
    return errorResponse("Webhook failed", 500);
  }
  return Response.json({ success: true, data: null, error: null });
}
