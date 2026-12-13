import { Calendar, Folder } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatLongDate } from "@/lib/dashboard";
import type { ItemDetail } from "@/types/items";

interface SectionProps {
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}

export function Section({ title, icon: Icon, children }: SectionProps) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        {Icon && <Icon className="size-4" />}
        {title}
      </h3>
      {children}
    </section>
  );
}

export function ItemCollectionsSection({ item }: { item: ItemDetail }) {
  return (
    <Section title="Collections" icon={Folder}>
      {item.collections.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {item.collections.map((collection) => (
            <Badge key={collection.id} variant="outline">
              {collection.name}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Not in any collection</p>
      )}
    </Section>
  );
}

export function ItemDatesSection({ item }: { item: ItemDetail }) {
  return (
    <Section title="Details" icon={Calendar}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Created</dt>
        <dd className="text-right">{formatLongDate(item.createdAt)}</dd>
        <dt className="text-muted-foreground">Updated</dt>
        <dd className="text-right">{formatLongDate(item.updatedAt)}</dd>
      </dl>
    </Section>
  );
}
