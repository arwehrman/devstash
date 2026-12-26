import type { Metadata } from "next";

import { BillingSection } from "@/components/settings/BillingSection";
import { ChangePasswordDialog } from "@/components/settings/ChangePasswordDialog";
import { DeleteAccountDialog } from "@/components/settings/DeleteAccountDialog";
import { EditorPreferencesForm } from "@/components/settings/EditorPreferencesForm";
import { getUsageCounts } from "@/lib/db/plan-limits";
import { requireUser } from "@/lib/require-user";

export const metadata: Metadata = { title: "Settings · Devstash" };

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  // The layout doesn't run again on every navigation, so the page checks the user too.
  const user = await requireUser();
  const [{ checkout }, usage] = await Promise.all([searchParams, getUsageCounts(user.id)]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">Settings</h1>
        <p className="mt-1 text-muted-foreground">Manage your plan, editor and account</p>
      </header>

      <BillingSection
        isPro={user.isPro}
        hasStripeCustomer={user.hasStripeCustomer}
        hasSubscription={user.hasSubscription}
        itemCount={usage.itemCount}
        collectionCount={usage.collectionCount}
        checkout={checkout}
      />

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-semibold">Editor</h2>
          <p className="text-sm text-muted-foreground">
            For snippets and commands. Changes save automatically.
          </p>
        </div>
        <EditorPreferencesForm />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Account</h2>
        <div className="divide-y rounded-xl border bg-card">
          {user.hasPassword && (
            <div className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <p className="font-medium">Password</p>
                <p className="text-sm text-muted-foreground">
                  Change the password you use to sign in.
                </p>
              </div>
              <ChangePasswordDialog email={user.email} />
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <p className="font-medium text-destructive">Delete account</p>
              <p className="text-sm text-muted-foreground">
                Permanently delete your account and everything in it.
              </p>
            </div>
            <DeleteAccountDialog />
          </div>
        </div>
      </section>
    </div>
  );
}
