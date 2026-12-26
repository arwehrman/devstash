import type { SidebarData } from "@/components/dashboard/Sidebar";
import { getCollectionOptions, getSidebarCollections } from "@/lib/db/collections";
import { getSystemItemTypes } from "@/lib/db/item-types";
import { getUsageCounts } from "@/lib/db/plan-limits";
import { getSearchItems } from "@/lib/db/search";
import type { CurrentUser } from "@/types/users";

const SIDEBAR_RECENT_COLLECTIONS_LIMIT = 5;

// Shared by every layout that renders the dashboard shell.
export async function getSidebarData(user: CurrentUser): Promise<SidebarData> {
  const [itemTypes, collections, collectionOptions, searchItems, usage] = await Promise.all([
    getSystemItemTypes(user.id),
    getSidebarCollections(user.id, SIDEBAR_RECENT_COLLECTIONS_LIMIT),
    getCollectionOptions(user.id),
    getSearchItems(user.id),
    getUsageCounts(user.id),
  ]);

  // Only the user fields the dashboard shell needs are sent to the client.
  const { name, email, image, editorPreferences } = user;
  return {
    itemTypes,
    collections,
    collectionOptions,
    searchItems,
    editorPreferences,
    plan: { isPro: user.isPro, ...usage },
    user: { name, email, image },
  };
}
