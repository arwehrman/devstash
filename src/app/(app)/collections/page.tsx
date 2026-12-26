import type { Metadata } from "next";

import { CollectionCard } from "@/components/dashboard/CollectionCard";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Pagination } from "@/components/dashboard/Pagination";
import { formatCount } from "@/lib/dashboard";
import { getCollectionsPage } from "@/lib/db/collections";
import { parsePageParam } from "@/lib/pagination";
import { requireUser } from "@/lib/require-user";

export const metadata: Metadata = { title: "Collections · Devstash" };

export default async function CollectionsPage({ searchParams }: PageProps<"/collections">) {
  // The layout doesn't run again on every navigation, so the page checks the user too.
  const user = await requireUser();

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
