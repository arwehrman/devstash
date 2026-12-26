"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

import { ItemDrawer } from "@/components/items/ItemDrawer";
import { usePathnameChange } from "@/hooks/use-pathname-change";
import { parseItemDetail, type ItemDetailJson } from "@/lib/items";
import type { ActionResult } from "@/types/actions";
import type { ItemCollectionSummary, ItemDetail, ItemDrawerStatus, ItemPreview } from "@/types/items";

interface ItemDrawerContextValue {
  openItem: (item: ItemPreview) => void;
  // Updates the favorite state shown in the drawer, if it's showing that item.
  syncFavorite: (itemId: string, isFavorite: boolean) => void;
  // The same for the pinned state.
  syncPinned: (itemId: string, isPinned: boolean) => void;
}

const ItemDrawerContext = createContext<ItemDrawerContextValue | null>(null);

export function useItemDrawer() {
  const context = useContext(ItemDrawerContext);
  if (!context) throw new Error("useItemDrawer must be used within ItemDrawerProvider");
  return context;
}

interface ItemDrawerProviderProps {
  collections: ItemCollectionSummary[];
  children: React.ReactNode;
}

// Holds the drawer state for the server-rendered pages inside the dashboard shell.
export function ItemDrawerProvider({ collections, children }: ItemDrawerProviderProps) {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState<ItemPreview | null>(null);
  const [detail, setDetail] = useState<ItemDetail | null>(null);
  const [status, setStatus] = useState<ItemDrawerStatus>("loading");
  const [editing, setEditing] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const openItemIdRef = useRef<string | null>(null);

  usePathnameChange(() => setOpen(false));

  const openItem = useCallback(async (item: ItemPreview) => {
    // A newer click wins over a request still in flight.
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    openItemIdRef.current = item.id;

    setSummary(item);
    setDetail(null);
    setStatus("loading");
    setEditing(false);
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

  const handleItemSaved = useCallback((item: ItemDetail) => {
    // A save that finishes after another item was opened mustn't overwrite that item.
    if (openItemIdRef.current !== item.id) return;
    setDetail(item);
    setEditing(false);
  }, []);

  const handleItemDeleted = useCallback((itemId: string) => {
    // A delete that finishes after another item was opened mustn't close that item.
    if (openItemIdRef.current !== itemId) return;
    requestRef.current?.abort();
    setOpen(false);
  }, []);

  const syncFavorite = useCallback((itemId: string, isFavorite: boolean) => {
    if (openItemIdRef.current !== itemId) return;
    setSummary((current) => current && { ...current, isFavorite });
    setDetail((current) => current && { ...current, isFavorite });
  }, []);

  const syncPinned = useCallback((itemId: string, isPinned: boolean) => {
    if (openItemIdRef.current !== itemId) return;
    setSummary((current) => current && { ...current, isPinned });
    setDetail((current) => current && { ...current, isPinned });
  }, []);

  const value = useMemo(
    () => ({ openItem, syncFavorite, syncPinned }),
    [openItem, syncFavorite, syncPinned]
  );

  return (
    <ItemDrawerContext.Provider value={value}>
      {children}
      <ItemDrawer
        open={open}
        onOpenChange={handleOpenChange}
        summary={summary}
        detail={detail}
        status={status}
        collections={collections}
        editing={editing}
        onEditingChange={setEditing}
        onItemSaved={handleItemSaved}
        onItemDeleted={handleItemDeleted}
      />
    </ItemDrawerContext.Provider>
  );
}
