"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

import { ItemDrawer } from "@/components/items/ItemDrawer";
import { parseItemDetail, type ItemDetailJson } from "@/lib/items";
import type { ActionResult } from "@/types/actions";
import type { DashboardItem, ItemDetail, ItemDrawerStatus } from "@/types/items";

interface ItemDrawerContextValue {
  openItem: (item: DashboardItem) => void;
}

const ItemDrawerContext = createContext<ItemDrawerContextValue | null>(null);

export function useItemDrawer() {
  const context = useContext(ItemDrawerContext);
  if (!context) throw new Error("useItemDrawer must be used within ItemDrawerProvider");
  return context;
}

// Holds the drawer state for the server-rendered pages inside the dashboard shell.
export function ItemDrawerProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState<DashboardItem | null>(null);
  const [detail, setDetail] = useState<ItemDetail | null>(null);
  const [status, setStatus] = useState<ItemDrawerStatus>("loading");
  const requestRef = useRef<AbortController | null>(null);

  const openItem = useCallback(async (item: DashboardItem) => {
    // A newer click wins over a request still in flight.
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    setSummary(item);
    setDetail(null);
    setStatus("loading");
    setOpen(true);

    try {
      const response = await fetch(`/api/items/${encodeURIComponent(item.id)}`, {
        signal: controller.signal,
      });
      const body = (await response.json()) as ActionResult<ItemDetailJson>;
      if (!response.ok || !body.success || !body.data) throw new Error(body.error ?? "Failed");

      setDetail(parseItemDetail(body.data));
      setStatus("ready");
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error("Failed to load item:", error);
      setStatus("error");
    }
  }, []);

  const handleOpenChange = useCallback((next: boolean) => {
    setOpen(next);
    if (!next) requestRef.current?.abort();
  }, []);

  const value = useMemo(() => ({ openItem }), [openItem]);

  return (
    <ItemDrawerContext.Provider value={value}>
      {children}
      <ItemDrawer
        open={open}
        onOpenChange={handleOpenChange}
        summary={summary}
        detail={detail}
        status={status}
      />
    </ItemDrawerContext.Provider>
  );
}
