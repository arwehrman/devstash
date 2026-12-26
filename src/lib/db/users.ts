import { cache } from "react";

import type { EditorPreferences } from "@/lib/editor-preferences";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/session";
import { parseEditorPreferences } from "@/lib/validations/editor-preferences";
import type { CurrentUser } from "@/types/users";

// The signed-in user, loaded from the database. Null when signed out, or when the
// session outlives the account (e.g. deleted on another device).
// cache() dedupes the lookup when a layout and page both call it in one request.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const userId = await getSessionUserId();
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      createdAt: true,
      password: true,
      isPro: true,
      stripeCustomerId: true,
      stripeSubscriptionId: true,
      editorPreferences: true,
    },
  });
  if (!user) return null;

  // The password hash and Stripe ids never leave this function; callers only need to know
  // whether they exist.
  const { password, stripeCustomerId, stripeSubscriptionId, editorPreferences, ...rest } = user;
  return {
    ...rest,
    hasPassword: password !== null,
    hasStripeCustomer: stripeCustomerId !== null,
    hasSubscription: stripeSubscriptionId !== null,
    editorPreferences: parseEditorPreferences(editorPreferences),
  };
});

// Merges the changes into the stored preferences and returns the result, or null when the
// account no longer exists. Raw SQL because Prisma can only replace a whole JSON value, and
// reading it first would let two saves at the same time undo each other.
export async function updateEditorPreferences(
  userId: string,
  changes: Partial<EditorPreferences>
): Promise<EditorPreferences | null> {
  const rows = await prisma.$queryRaw<{ editorPreferences: unknown }[]>`
    UPDATE "User"
    SET
      "editorPreferences" = CASE
        WHEN jsonb_typeof("editorPreferences") = 'object' THEN "editorPreferences"
        ELSE '{}'::jsonb
      END || ${JSON.stringify(changes)}::jsonb,
      "updatedAt" = NOW() AT TIME ZONE 'UTC'
    WHERE "id" = ${userId}
    RETURNING "editorPreferences"
  `;
  return rows.length > 0 ? parseEditorPreferences(rows[0].editorPreferences) : null;
}
