import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { EmptyState } from "@/components/dashboard/EmptyState";
import { ItemCard } from "@/components/dashboard/ItemCard";
import { FileRow } from "@/components/items/FileRow";
import { ImageCard } from "@/components/items/ImageCard";
import { SIGN_IN_PATH } from "@/lib/auth-redirect";
import { formatTypeName, getTypeNameFromSlug } from "@/lib/dashboard";
import { getSystemItemTypeByName } from "@/lib/db/item-types";
import { getItemsByType } from "@/lib/db/items";
import { getCurrentUser } from "@/lib/db/users";

export async function generateMetadata({
  params,
}: PageProps<"/items/[type]">): Promise<Metadata> {
  const typeName = getTypeNameFromSlug((await params).type);
  return { title: typeName ? `${formatTypeName(typeName)} · Devstash` : "Devstash" };
}

export default async function ItemsByTypePage({ params }: PageProps<"/items/[type]">) {
  // Pages render alongside their layout, so the page checks the user too.
  const user = await getCurrentUser();
  if (!user) redirect(SIGN_IN_PATH);

  // URLs use the plural type name, e.g. /items/snippets.
  const typeName = getTypeNameFromSlug((await params).type);
  const itemType = typeName ? await getSystemItemTypeByName(typeName) : null;
  if (!itemType) notFound();

  const items = await getItemsByType(user.id, itemType.id);
  const title = formatTypeName(itemType.name);
  const isImageGallery = itemType.name === "image";
  const isFileList = itemType.name === "file";

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">{title}</h1>
        <p className="mt-1 text-muted-foreground">
          {items.length} {items.length === 1 ? "item" : "items"}
        </p>
      </header>

      {items.length === 0 ? (
        <EmptyState
          title={`No ${title.toLowerCase()} yet`}
          description={`${title} you save will show up here.`}
        />
      ) : isImageGallery ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ImageCard key={item.id} item={item} />
          ))}
        </div>
      ) : isFileList ? (
        <ul className="flex flex-col rounded-xl border bg-card p-1.5">
          {items.map((item) => (
            <FileRow key={item.id} item={item} />
          ))}
        </ul>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
