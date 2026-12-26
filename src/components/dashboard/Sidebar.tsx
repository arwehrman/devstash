"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings } from "lucide-react";

import { Logo } from "@/components/brand/Logo";
import {
  FavoriteCollectionLink,
  FavoritesPageLink,
  RecentCollectionLink,
  SidebarSection,
  SidebarSubHeading,
  TypeLink,
} from "@/components/dashboard/SidebarLinks";
import { UserMenu } from "@/components/dashboard/UserMenu";
import { buttonVariants } from "@/components/ui/button";
import type { EditorPreferences } from "@/lib/editor-preferences";
import type { PlanUsage } from "@/lib/plan-limits";
import type { CollectionOption, SidebarCollections } from "@/types/collections";
import type { ItemTypeWithCount } from "@/types/items";
import type { SearchItem } from "@/types/search";
import type { SidebarUser } from "@/types/users";

export interface SidebarData {
  itemTypes: ItemTypeWithCount[];
  collections: SidebarCollections;
  // Every collection, for the item forms' picker and search (the sidebar's own lists are capped).
  collectionOptions: CollectionOption[];
  searchItems: SearchItem[];
  // For the code editors in the item drawer and the New Item dialog.
  editorPreferences: EditorPreferences;
  // For the create dialogs' limits and the Pro badge.
  plan: PlanUsage;
  user: SidebarUser | null;
}

interface SidebarProps {
  data: SidebarData;
  onNavigate?: () => void;
}

export function Sidebar({ data, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { itemTypes, collections, plan, user } = data;
  const nav = { pathname, onNavigate };

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 shrink-0 items-center px-4">
        <Logo />
      </div>

      <nav className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-2 py-4">
        <FavoritesPageLink {...nav} />

        <SidebarSection title="Types">
          {itemTypes.map((type) => (
            <TypeLink key={type.id} type={type} isPro={plan.isPro} {...nav} />
          ))}
        </SidebarSection>

        <SidebarSection title="Collections">
          <SidebarSubHeading>Favorites</SidebarSubHeading>
          {collections.favorites.map((collection) => (
            <FavoriteCollectionLink key={collection.id} collection={collection} {...nav} />
          ))}

          <SidebarSubHeading>Recent</SidebarSubHeading>
          {collections.recent.map((collection) => (
            <RecentCollectionLink key={collection.id} collection={collection} {...nav} />
          ))}

          <Link
            href="/collections"
            onClick={onNavigate}
            className="mt-1 px-2 py-1.5 pointer-coarse:py-2.5 text-sm text-muted-foreground hover:text-foreground"
          >
            View all collections
          </Link>
        </SidebarSection>
      </nav>

      <div className="flex shrink-0 items-center gap-2 border-t p-2">
        {user && <UserMenu user={user} onNavigate={onNavigate} />}
        <Link
          href="/settings"
          onClick={onNavigate}
          aria-label="Settings"
          className={buttonVariants({ variant: "ghost", size: "icon-sm", className: "ml-auto" })}
        >
          <Settings />
        </Link>
      </div>
    </div>
  );
}
