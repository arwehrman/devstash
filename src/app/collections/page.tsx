import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CollectionCard } from "@/components/dashboard/CollectionCard";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Pagination } from "@/components/dashboard/Pagination";
import { SIGN_IN_PATH } from "@/lib/auth-redirect";
import { formatCount } from "@/lib/dashboard";
import { getCollectionsPage } from "@/lib/db/collections";
import { getCurrentUser } from "@/lib/db/users";
import { parsePageParam } from "@/lib/pagination";

export const metadata: Metadata = { title: "Collections · Devstash" };

export default async function CollectionsPage({ searchParams }: PageProps<"/collections">) {
  // Pages render alongside their layout, so the page checks the user too.
  const user = await getCurrentUser();
  if (!user) redirect(SIGN_IN_PATH);

  const {
    entries: collections,
    total,
    page,
    pageCount,
  } = await getCollectionsPage(user.id, parsePageParam((await searchParams).page));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">Collections</h1>
        <p className="mt-1 text-muted-foreground">
          {formatCount(total, "collection")}
        </p>
      </header>

      {total === 0 ? (
        <EmptyState
          title="No collections yet"
          description="Collections group related items, like React Patterns or Interview Prep."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {collections.map((collection) => (
              <CollectionCard key={collection.id} collection={collection} />
            ))}
          </div>
          <Pagination basePath="/collections" page={page} pageCount={pageCount} />
        </>
      )}
    </div>
  );
}
