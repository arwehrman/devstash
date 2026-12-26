"use client";

import { useState, useTransition } from "react";
import { FolderPlus } from "lucide-react";

import { createCollection } from "@/actions/collections";
import { CollectionForm } from "@/components/collections/CollectionForm";
import { PlanLimitNotice } from "@/components/settings/PlanLimitNotice";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getCollectionLimitMessage, type PlanUsage } from "@/lib/plan-limits";

// "New Collection" button and dialog. The form unmounts on close, so each opening starts empty.
export function CreateCollectionDialog({ plan }: { plan: PlanUsage }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const limitMessage = getCollectionLimitMessage(plan.isPro, plan.collectionCount);

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger render={<Button variant="outline" aria-label="New collection" />}>
        <FolderPlus />
        <span className="hidden sm:inline">New Collection</span>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New collection</DialogTitle>
          {!limitMessage && (
            <DialogDescription>Group related items of any type.</DialogDescription>
          )}
        </DialogHeader>
        {limitMessage ? (
          <PlanLimitNotice message={limitMessage} onNavigate={() => setOpen(false)} />
        ) : (
          <CollectionForm
            onSubmit={createCollection}
            onSaved={() => setOpen(false)}
            submitLabel="Create collection"
            pendingLabel="Creating…"
            successMessage="Collection created"
            errorMessage="Couldn't create the collection."
            pending={pending}
            startTransition={startTransition}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
