import { connection } from "next/server";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getSidebarData } from "@/lib/db/sidebar";
import { requireUser } from "@/lib/require-user";

// Shared by every signed-in page, so the sidebar and top bar stay in place between them.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  await connection();

  // The proxy already guards these pages; this also covers an expired session or a deleted
  // account. It doesn't run again when moving between pages, so each page checks too.
  const user = await requireUser();
  const sidebar = await getSidebarData(user);

  return <DashboardShell sidebar={sidebar}>{children}</DashboardShell>;
}
