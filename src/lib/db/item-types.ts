import { prisma } from "@/lib/prisma";
import type { DashboardItemType, ItemTypeWithCount } from "@/types/items";

// System types have no sort column, so the sidebar uses this fixed order.
const SYSTEM_TYPE_ORDER = [
  "snippet",
  "prompt",
  "command",
  "note",
  "file",
  "image",
  "link",
];

export async function getSystemItemTypeByName(
  name: string
): Promise<DashboardItemType | null> {
  return prisma.itemType.findFirst({
    where: { isSystem: true, name },
    select: { id: true, name: true, icon: true, color: true },
  });
}

// For creating items: the system types are seeded, so a missing one is a setup error.
export async function requireSystemItemType(name: string): Promise<DashboardItemType> {
  const type = await getSystemItemTypeByName(name);
  if (!type) throw new Error(`System item type "${name}" is missing`);
  return type;
}

export async function getSystemItemTypes(
  userId: string
): Promise<ItemTypeWithCount[]> {
  const types = await prisma.itemType.findMany({
    where: { isSystem: true },
    select: {
      id: true,
      name: true,
      icon: true,
      color: true,
      _count: { select: { items: { where: { userId } } } },
    },
  });

  return types
    .map(({ _count, ...type }) => ({ ...type, count: _count.items }))
    .sort(
      (a, b) =>
        SYSTEM_TYPE_ORDER.indexOf(a.name) - SYSTEM_TYPE_ORDER.indexOf(b.name)
    );
}
