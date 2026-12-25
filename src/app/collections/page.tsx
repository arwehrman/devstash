import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CollectionCard } from "@/components/dashboard/CollectionCard";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { SIGN_IN_PATH } from "@/lib/auth-redirect";
import { getAllCollections } from "@/lib/db/collections";
import { getCurrentUser } from "@/lib/db/users";

export const metadata: Metadata = { title: "Collections · Devstash" };

export default async function CollectionsPage() {
  // Pages render alongside their layout, so the page checks the user too.
  const user = await getCurrentUser();
  if (!user) redirect(SIGN_IN_PATH);

  const collections = await getAllCollections(user.id);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">Collections</h1>
        <p className="mt-1 text-muted-foreground">
          {collections.length} {collections.length === 1 ? "collection" : "collections"}
        </p>
      </header>

      {collections.length === 0 ? (
        <EmptyState
          title="No collections yet"
          description="Collections group related items, like React Patterns or Interview Prep."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {collections.map((collection) => (
            <CollectionCard key={collection.id} collection={collection} />
          ))}
        </div>
      )}
    </div>
  );
}
