"use server";

import { actionError } from "@/lib/action-result";
import { BillingError, createCheckoutUrl, createPortalUrl } from "@/lib/billing";
import { getSessionUserId } from "@/lib/session";
import { BILLING_INTERVAL_SCHEMA } from "@/lib/validations/billing";
import { getFirstIssueMessage } from "@/lib/validations/errors";
import type { ActionResult } from "@/types/actions";

const GENERIC_ERROR = "Something went wrong. Please try again.";
const SIGNED_OUT_ERROR = "Your session has ended. Please sign in again.";

// Both return the Stripe URL to send the browser to.

export async function startCheckout(interval: unknown): Promise<ActionResult<string>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  const parsed = BILLING_INTERVAL_SCHEMA.safeParse(interval);
  if (!parsed.success) return actionError(getFirstIssueMessage(parsed.error));

  return toResult("Start checkout", createCheckoutUrl(userId, parsed.data));
}

export async function openBillingPortal(): Promise<ActionResult<string>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  return toResult("Open billing portal", createPortalUrl(userId));
}

async function toResult(name: string, call: Promise<string | null>): Promise<ActionResult<string>> {
  try {
    const url = await call;
    // The session can outlive the account, e.g. when it's deleted on another device.
    if (!url) return actionError(SIGNED_OUT_ERROR);
    return { success: true, data: url, error: null };
  } catch (error) {
    if (error instanceof BillingError) return actionError(error.message);
    console.error(`${name} failed:`, error);
    return actionError(GENERIC_ERROR);
  }
}
