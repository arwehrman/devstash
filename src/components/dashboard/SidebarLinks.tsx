import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Folder, Star } from "lucide-react";

import { ItemTypeIcon } from "@/components/items/ItemTypeIcon";
import { Badge } from "@/components/ui/badge";
import { formatTypeName, getCollectionHref, getItemTypeHref } from "@/lib/dashboard";
import { isProItemType } from "@/lib/plan-limits";
import { cn } from "@/lib/utils";
import type { DashboardCollection } from "@/types/collections";
import type { ItemTypeWithCount } from "@/types/items";

// Shared by the sidebar's links: the current path marks the active link, and onNavigate
// closes the mobile drawer.
interface NavProps {
  pathname: string;
  onNavigate?: () => void;
}

interface SidebarLinkProps {
  href: string;
  active: boolean;
  onNavigate?: () => void;
  children: React.ReactNode;
}

function SidebarLink({ href, active, onNavigate, children }: SidebarLinkProps) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "flex pointer-coarse:min-h-10 items-center gap-3 rounded-md px-2 py-1.5 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        active && "bg-sidebar-accent text-sidebar-accent-foreground"
      )}
    >
      {children}
    </Link>
  );
}

interface SidebarSectionProps {
  title: string;
  children: React.ReactNode;
}

// A collapsible group of links with a toggle heading.
export function SidebarSection({ title, children }: SidebarSectionProps) {
  const [open, setOpen] = useState(true);

  return (
    <section className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex pointer-coarse:min-h-10 items-center gap-1 px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        {title}
        <ChevronDown
          className={cn("size-3.5 transition-transform", !open && "-rotate-90")}
        />
      </button>
      {open && children}
    </section>
  );
}

export function SidebarSubHeading({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2 px-2 text-[0.7rem] font-medium tracking-wider text-muted-foreground/70 uppercase">
      {children}
    </p>
  );
}

// The page with all favorite items and collections.
export function FavoritesPageLink({ pathname, onNavigate }: NavProps) {
  return (
    <SidebarLink href="/favorites" active={pathname === "/favorites"} onNavigate={onNavigate}>
      <Star className="size-4 shrink-0 text-muted-foreground" />
      <span className="flex-1 truncate">Favorites</span>
    </SidebarLink>
  );
}

interface TypeLinkProps extends NavProps {
  type: ItemTypeWithCount;
  isPro: boolean;
}

// An item type with its icon, a Pro badge for types the user's plan lacks, and the user's item count.
export function TypeLink({ type, isPro, pathname, onNavigate }: TypeLinkProps) {
  const href = getItemTypeHref(type.name);

  return (
    <SidebarLink href={href} active={pathname === href} onNavigate={onNavigate}>
      <ItemTypeIcon icon={type.icon} color={type.color} className="size-4 shrink-0" />
      <span className="flex-1 truncate">{formatTypeName(type.name)}</span>
      {!isPro && isProItemType(type.name) && (
        <Badge
          variant="outline"
          className="h-4 px-1.5 text-[0.6rem] tracking-wider text-muted-foreground uppercase"
        >
          Pro
        </Badge>
      )}
      <span className="text-xs text-muted-foreground">{type.count}</span>
    </SidebarLink>
  );
}

interface CollectionLinkProps extends NavProps {
  collection: DashboardCollection;
}

// A favorite collection: folder icon and a star.
export function FavoriteCollectionLink({ collection, pathname, onNavigate }: CollectionLinkProps) {
  const href = getCollectionHref(collection.id);

  return (
    <SidebarLink href={href} active={pathname === href} onNavigate={onNavigate}>
      <Folder className="size-4 shrink-0 text-muted-foreground" />
      <span className="flex-1 truncate">{collection.name}</span>
      <Star className="size-3.5 fill-yellow-400 text-yellow-400" />
    </SidebarLink>
  );
}

// A recent collection: a dot in its most-used type's color and its item count.
export function RecentCollectionLink({ collection, pathname, onNavigate }: CollectionLinkProps) {
  const href = getCollectionHref(collection.id);

  return (
    <SidebarLink href={href} active={pathname === href} onNavigate={onNavigate}>
      <span
        className="mx-1 size-2 shrink-0 rounded-full bg-muted-foreground"
        style={{ backgroundColor: collection.types[0]?.color ?? undefined }}
      />
      <span className="flex-1 truncate">{collection.name}</span>
      <span className="text-xs text-muted-foreground">{collection.itemCount}</span>
    </SidebarLink>
  );
}
