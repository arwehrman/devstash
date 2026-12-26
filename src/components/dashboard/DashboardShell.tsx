"use client";

import { useState } from "react";

import { Sidebar, type SidebarData } from "@/components/dashboard/Sidebar";
import { TopBar } from "@/components/dashboard/TopBar";
import { EditorPreferencesProvider } from "@/components/editor/EditorPreferencesContext";
import { ItemDrawerProvider } from "@/components/items/ItemDrawerProvider";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { usePathnameChange } from "@/hooks/use-pathname-change";
import { cn } from "@/lib/utils";

interface DashboardShellProps {
  sidebar: SidebarData;
  children: React.ReactNode;
}

export function DashboardShell({ sidebar, children }: DashboardShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  usePathnameChange(() => setMobileOpen(false));

  return (
    <EditorPreferencesProvider initialPreferences={sidebar.editorPreferences}>
      {/* Around the top bar too, so search can open items. */}
      <ItemDrawerProvider collections={sidebar.collectionOptions}>
        <div className="flex h-screen">
          <aside
            className={cn(
              "hidden shrink-0 overflow-hidden border-r transition-[width] duration-200 md:block",
              collapsed ? "w-0 border-r-0" : "w-64"
            )}
            aria-hidden={collapsed}
            inert={collapsed}
          >
            <div className="h-full w-64">
              <Sidebar data={sidebar} />
            </div>
          </aside>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetContent side="left" className="w-72 gap-0 p-0 md:hidden">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <Sidebar
                data={sidebar}
                onNavigate={() => setMobileOpen(false)}
              />
            </SheetContent>
          </Sheet>

          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar
              itemTypes={sidebar.itemTypes}
              collections={sidebar.collectionOptions}
              searchItems={sidebar.searchItems}
              plan={sidebar.plan}
              onToggleSidebar={() => setCollapsed((prev) => !prev)}
              onOpenMobileSidebar={() => setMobileOpen(true)}
            />
            {/* The scroll padding keeps the top gap when Next.js scrolls to a new page's content. */}
            <main className="flex-1 scroll-pt-6 overflow-y-auto p-6">{children}</main>
          </div>
        </div>
      </ItemDrawerProvider>
    </EditorPreferencesProvider>
  );
}
