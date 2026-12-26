import type { EditorPreferences } from "@/lib/editor-preferences";

export interface SidebarUser {
  name: string | null;
  email: string;
  image: string | null;
}

export interface CurrentUser extends SidebarUser {
  id: string;
  createdAt: Date;
  // False for OAuth-only accounts, which can't change a password.
  hasPassword: boolean;
  isPro: boolean;
  // Has paid or started to pay before, so the Stripe customer portal can be opened.
  hasStripeCustomer: boolean;
  // Can be true while isPro is false, e.g. when payments have failed for good.
  hasSubscription: boolean;
  editorPreferences: EditorPreferences;
}
