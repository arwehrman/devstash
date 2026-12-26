import { PanelLeft } from "lucide-react";

import { CreateCollectionDialog } from "@/components/collections/CreateCollectionDialog";
import { CreateItemDialog } from "@/components/items/CreateItemDialog";
import { GlobalSearch } from "@/components/search/GlobalSearch";
import { Button } from "@/components/ui/button";
import type { PlanUsage } from "@/lib/plan-limits";
import type { CollectionOption } from "@/types/collections";
import type { DashboardItemType } from "@/types/items";
import type { SearchItem } from "@/types/search";

interface TopBarProps {
  itemTypes: DashboardItemType[];
  collections: CollectionOption[];
  searchItems: SearchItem[];
  plan: PlanUsage;
  onToggleSidebar: () => void;
  onOpenMobileSidebar: () => void;
}

export function TopBar({
  itemTypes,
  collections,
  searchItems,
  plan,
  onToggleSidebar,
  onOpenMobileSidebar,
}: TopBarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b px-4">
      <Button
        variant="ghost"
        size="icon"
        className="hidden md:inline-flex"
        onClick={onToggleSidebar}
        aria-label="Toggle sidebar"
      >
        <PanelLeft />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={onOpenMobileSidebar}
        aria-label="Open sidebar"
      >
        <PanelLeft />
      </Button>
      <GlobalSearch items={searchItems} collections={collections} />
      <div className="ml-auto flex items-center gap-2">
        <CreateCollectionDialog plan={plan} />
        <CreateItemDialog itemTypes={itemTypes} collections={collections} plan={plan} />
      </div>
    </header>
  );
}
