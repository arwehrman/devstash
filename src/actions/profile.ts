"use server";

import { signOut } from "@/auth";
import { actionError } from "@/lib/action-result";
import { SIGN_IN_PATH } from "@/lib/auth-redirect";
import { cancelBilling } from "@/lib/billing";
import { getUserFileKeys } from "@/lib/db/item-files";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { deleteR2ObjectsQuietly } from "@/lib/r2";
import { checkRateLimit, getRateLimitMessage } from "@/lib/rate-limit";
import { getSessionUserId } from "@/lib/session";
import { CHANGE_PASSWORD_SCHEMA } from "@/lib/validations/auth";
import { getFirstIssueMessage } from "@/lib/validations/errors";
import { PASSWORD_RESET_PREFIX } from "@/lib/verification-tokens";
import type { ActionResult } from "@/types/actions";

const GENERIC_ERROR = "Something went wrong. Please try again.";
const SIGNED_OUT_ERROR = "Your session has ended. Please sign in again.";
const CANCEL_SUBSCRIPTION_ERROR =
  "Couldn't cancel your subscription, so your account wasn't deleted. Please try again.";

export type ChangePasswordResult = ActionResult;

export async function changePassword(
  _prevState: ChangePasswordResult,
  formData: FormData,
): Promise<ChangePasswordResult> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  const parsed = CHANGE_PASSWORD_SCHEMA.safeParse({
    currentPassword: formData.get("currentPassword"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return actionError(getFirstIssueMessage(parsed.error));

  // Limits guessing the current password with a stolen or unattended session.
  const rateLimit = await checkRateLimit("changePassword", userId);
  if (!rateLimit.success) return actionError(getRateLimitMessage(rateLimit.reset));

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, password: true },
    });
    // OAuth-only accounts have no password to change.
    if (!user?.password) return actionError("This account doesn't use a password.");

    const valid = await verifyPassword(parsed.data.currentPassword, user.password);
    if (!valid) return actionError("Current password is incorrect");

    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { password: passwordHash } }),
      // A reset link requested before the change shouldn't still work afterwards.
      prisma.verificationToken.deleteMany({
        where: { identifier: PASSWORD_RESET_PREFIX + user.email },
      }),
    ]);
    return { success: true, data: null, error: null };
  } catch (error) {
    console.error("Change password failed:", error);
    return actionError(GENERIC_ERROR);
  }
}

export type DeleteAccountResult = ActionResult;

// Used with useActionState, which also passes the previous state; it isn't needed here.
export async function deleteAccount(): Promise<DeleteAccountResult> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, stripeCustomerId: true },
    });
    if (!user) return actionError(SIGNED_OUT_ERROR);

    // Before the delete, and it stops the delete when it fails: once the account is gone,
    // nothing would link it to a subscription that's still being charged.
    if (user.stripeCustomerId) {
      try {
        await cancelBilling(user.stripeCustomerId);
      } catch (error) {
        console.error("Cancel subscription failed:", error);
        return actionError(CANCEL_SUBSCRIPTION_ERROR);
      }
    }

    const fileKeys = await getUserFileKeys(userId);

    await prisma.$transaction([
      // Verification and reset tokens aren't linked to the user, so the cascade doesn't remove them.
      prisma.verificationToken.deleteMany({
        where: { identifier: { in: [user.email, PASSWORD_RESET_PREFIX + user.email] } },
      }),
      // Items go first: Item.typeId is ON DELETE RESTRICT, so this avoids relying on the
      // cascade removing items before the user's custom item types.
      prisma.item.deleteMany({ where: { userId } }),
      // Collections, tags, custom types, accounts and sessions cascade.
      prisma.user.delete({ where: { id: userId } }),
    ]);
    // Uploaded files are removed once the account is gone; a failure is only logged.
    await deleteR2ObjectsQuietly(fileKeys);
  } catch (error) {
    console.error("Delete account failed:", error);
    return actionError(GENERIC_ERROR);
  }

  // Redirects, so nothing after this runs.
  await signOut({ redirectTo: `${SIGN_IN_PATH}?deleted=1` });
  return { success: true, data: null, error: null };
}
