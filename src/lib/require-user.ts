import { redirect } from "next/navigation";

import { SIGN_IN_PATH } from "@/lib/auth-redirect";
import { getCurrentUser } from "@/lib/db/users";
import type { CurrentUser } from "@/types/users";

// The signed-in user, for signed-in pages and layouts. Redirects to sign-in when signed out
// or when the account no longer exists. Layouts don't run again on every navigation, so each
// page needs its own call.
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(SIGN_IN_PATH);
  return user;
}
