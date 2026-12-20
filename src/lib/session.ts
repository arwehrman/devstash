import { auth } from "@/auth";

// The signed-in user's id from the session, or null when signed out. It doesn't check
// that the account still exists; use getCurrentUser for that.
export async function getSessionUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}
