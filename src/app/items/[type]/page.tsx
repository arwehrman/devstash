import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { EmptyState } from "@/components/dashboard/EmptyState";
import { Pagination } from "@/components/dashboard/Pagination";
import { ItemGroups } from "@/components/items/ItemGroups";
import { SIGN_IN_PATH } from "@/lib/auth-redirect";
import {
  formatCount,
  formatTypeName,
  getItemTypeHref,
  getTypeNameFromSlug,
} from "@/lib/dashboard";
import { getSystemItemTypeByName } from "@/lib/db/item-types";
import { getItemsByType } from "@/lib/db/items";
import { getCurrentUser } from "@/lib/db/users";
import { parsePageParam } from "@/lib/pagination";

export async function generateMetadata({
  params,
}: PageProps<"/items/[type]">): Promise<Metadata> {
  const typeName = getTypeNameFromSlug((await params).type);
  return { title: typeName ? `${formatTypeName(typeName)} · Devstash` : "Devstash" };
}

export default async function ItemsByTypePage({
  params,
  searchParams,
}: PageProps<"/items/[type]">) {
  // Pages render alongside their layout, so the page checks the user too.
  const user = await getCurrentUser();
  if (!user) redirect(SIGN_IN_PATH);

  // URLs use the plural type name, e.g. /items/snippets.
  const typeName = getTypeNameFromSlug((await params).type);
  const itemType = typeName ? await getSystemItemTypeByName(typeName) : null;
  if (!itemType) notFound();

  const {
    entries: items,
    total,
    page,
    pageCount,
  } = await getItemsByType(user.id, itemType.id, parsePageParam((await searchParams).page));
  const title = formatTypeName(itemType.name);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">{title}</h1>
        <p className="mt-1 text-muted-foreground">
          {formatCount(total, "item")}
        </p>
      </header>

      {total === 0 ? (
        <EmptyState
          title={`No ${title.toLowerCase()} yet`}
          description={`${title} you save will show up here.`}
        />
      ) : (
        <>
          <ItemGroups items={items} />
          <Pagination basePath={getItemTypeHref(itemType.name)} page={page} pageCount={pageCount} />
        </>
      )}
    </div>
  );
}
