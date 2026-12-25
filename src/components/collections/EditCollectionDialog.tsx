"use client";

import { useTransition } from "react";

import { updateCollection } from "@/actions/collections";
import { CollectionForm } from "@/components/collections/CollectionForm";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CollectionSummary } from "@/types/collections";

interface EditCollectionDialogProps {
  collection: CollectionSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// The form unmounts on close, so each opening starts from the saved values.
export function EditCollectionDialog({ collection, open, onOpenChange }: EditCollectionDialogProps) {
  const [pending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit collection</DialogTitle>
          <DialogDescription>Change the collection&apos;s name and description.</DialogDescription>
        </DialogHeader>
        <CollectionForm
          initialValues={{ name: collection.name, description: collection.description ?? "" }}
          onSubmit={(values) => updateCollection(collection.id, values)}
          onSaved={() => onOpenChange(false)}
          submitLabel="Save"
          pendingLabel="Saving…"
          successMessage="Collection updated"
          errorMessage="Couldn't save the collection."
          pending={pending}
          startTransition={startTransition}
        />
      </DialogContent>
    </Dialog>
  );
}
