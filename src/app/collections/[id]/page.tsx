import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { CollectionActionBar } from "@/components/collections/CollectionActionBar";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Pagination } from "@/components/dashboard/Pagination";
import { ItemGroups } from "@/components/items/ItemGroups";
import { SIGN_IN_PATH } from "@/lib/auth-redirect";
import { formatCount, getCollectionHref } from "@/lib/dashboard";
import { getCollection } from "@/lib/db/collections";
import { getItemsByCollection } from "@/lib/db/items";
import { getCurrentUser } from "@/lib/db/users";
import { parsePageParam } from "@/lib/pagination";

export async function generateMetadata({
  params,
}: PageProps<"/collections/[id]">): Promise<Metadata> {
  const user = await getCurrentUser();
  const collection = user && (await getCollection(user.id, (await params).id));
  return { title: collection ? `${collection.name} · Devstash` : "Devstash" };
}

export default async function CollectionPage({
  params,
  searchParams,
}: PageProps<"/collections/[id]">) {
  // Pages render alongside their layout, so the page checks the user too.
  const user = await getCurrentUser();
  if (!user) redirect(SIGN_IN_PATH);

  const collection = await getCollection(user.id, (await params).id);
  if (!collection) notFound();

  const {
    entries: items,
    total,
    page,
    pageCount,
  } = await getItemsByCollection(user.id, collection.id, parsePageParam((await searchParams).page));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold wrap-break-word">{collection.name}</h1>
          {collection.description && (
            <p className="mt-1 wrap-break-word text-muted-foreground">{collection.description}</p>
          )}
          <p className="mt-1 text-sm text-muted-foreground">
            {formatCount(total, "item")}
          </p>
        </div>
        <CollectionActionBar collection={collection} />
      </header>

      {total === 0 ? (
        <EmptyState
          title="No items in this collection yet"
          description="Choose this collection when you create or edit an item to add it here."
        />
      ) : (
        <>
          <ItemGroups items={items} />
          <Pagination basePath={getCollectionHref(collection.id)} page={page} pageCount={pageCount} />
        </>
      )}
    </div>
  );
}
