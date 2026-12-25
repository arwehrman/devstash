import { ItemActionBar } from "@/components/items/ItemActionBar";
import { ItemTypeIcon } from "@/components/items/ItemTypeIcon";
import { Badge } from "@/components/ui/badge";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatTypeName } from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import type { ItemDetail, ItemPreview } from "@/types/items";

interface ItemDrawerHeaderProps {
  item: ItemPreview;
  // Null until the full item loads; the language badge and actions need it.
  detail: ItemDetail | null;
  editing: boolean;
  onEdit: () => void;
  onDeleted: (itemId: string) => void;
}

// Type icon, title, type and language badges, and the action bar (hidden while editing,
// when the edit form's Save/Cancel take its place).
export function ItemDrawerHeader({ item, detail, editing, onEdit, onDeleted }: ItemDrawerHeaderProps) {
  return (
    <SheetHeader className={cn("gap-4 p-6 pr-12", editing ? "pb-4" : "border-b")}>
      <div className="flex items-start gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted">
          <ItemTypeIcon icon={item.type.icon} color={item.type.color} className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <SheetTitle className="text-lg font-semibold break-words">{item.title}</SheetTitle>
          <SheetDescription className="sr-only">Item details</SheetDescription>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant="secondary">{formatTypeName(item.type.name)}</Badge>
            {detail?.language && <Badge variant="outline">{detail.language}</Badge>}
          </div>
        </div>
      </div>
      {!editing && (
        <ItemActionBar
          key={item.id}
          item={item}
          detail={detail}
          onEdit={onEdit}
          onDeleted={onDeleted}
        />
      )}
    </SheetHeader>
  );
}
