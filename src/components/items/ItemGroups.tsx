import { ItemCard } from "@/components/dashboard/ItemCard";
import { FileRow } from "@/components/items/FileRow";
import { ImageCard } from "@/components/items/ImageCard";
import type { ItemListEntry } from "@/types/items";

interface ItemGroupsProps {
  items: ItemListEntry[];
}

// Lists items in the layout that suits their type: text and link cards, an image gallery and
// file rows. Empty groups are hidden, and headings only show when there's more than one group.
export function ItemGroups({ items }: ItemGroupsProps) {
  const images = items.filter((item) => item.type.name === "image");
  const files = items.filter((item) => item.type.name === "file");
  const others = items.filter((item) => item.type.name !== "image" && item.type.name !== "file");
  const showHeadings = [others, images, files].filter((group) => group.length > 0).length > 1;

  return (
    <>
      {others.length > 0 && (
        <ItemGroup title="Items" showHeading={showHeadings}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {others.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        </ItemGroup>
      )}

      {images.length > 0 && (
        <ItemGroup title="Images" showHeading={showHeadings}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((item) => (
              <ImageCard key={item.id} item={item} />
            ))}
          </div>
        </ItemGroup>
      )}

      {files.length > 0 && (
        <ItemGroup title="Files" showHeading={showHeadings}>
          <ul className="flex flex-col rounded-xl border bg-card p-1.5">
            {files.map((item) => (
              <FileRow key={item.id} item={item} />
            ))}
          </ul>
        </ItemGroup>
      )}
    </>
  );
}

interface ItemGroupProps {
  title: string;
  showHeading: boolean;
  children: React.ReactNode;
}

function ItemGroup({ title, showHeading, children }: ItemGroupProps) {
  if (!showHeading) return children;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
