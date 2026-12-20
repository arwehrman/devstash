import { Folder, Layers } from "lucide-react";

import { StatsCards } from "@/components/dashboard/StatsCards";
import { ItemTypeIcon } from "@/components/items/ItemTypeIcon";
import { formatTypeName } from "@/lib/dashboard";
import type { ItemTypeWithCount } from "@/types/items";

interface UsageStatsProps {
  totalItems: number;
  totalCollections: number;
  itemTypes: ItemTypeWithCount[];
}

export function UsageStats({ totalItems, totalCollections, itemTypes }: UsageStatsProps) {
  const stats = [
    { label: "Items", value: totalItems, icon: Layers },
    { label: "Collections", value: totalCollections, icon: Folder },
  ];

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">Usage</h2>
      <StatsCards stats={stats} className="lg:grid-cols-2" />
      <div className="rounded-xl border bg-card">
        <h3 className="border-b px-4 py-3 text-sm font-medium text-muted-foreground">
          Items by type
        </h3>
        <ul className="grid sm:grid-cols-2">
          {itemTypes.map((type) => (
            <li key={type.id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <ItemTypeIcon icon={type.icon} color={type.color} className="size-4 shrink-0" />
              <span className="flex-1">{formatTypeName(type.name)}</span>
              <span className="font-medium tabular-nums">{type.count}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
