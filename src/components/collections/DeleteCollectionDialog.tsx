"use client";

import { useRouter } from "next/navigation";

import { deleteCollection } from "@/actions/collections";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import type { CollectionSummary } from "@/types/collections";

interface DeleteCollectionDialogProps {
  collection: CollectionSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Where to go after deleting; without it, the current page is refreshed.
  redirectTo?: string;
}

export function DeleteCollectionDialog({
  collection,
  open,
  onOpenChange,
  redirectTo,
}: DeleteCollectionDialogProps) {
  const router = useRouter();

  function handleDeleted() {
    // Replace, so Back doesn't lead to the deleted collection's 404.
    if (redirectTo) router.replace(redirectTo);
  }

  return (
    <ConfirmDeleteDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete this collection?"
      name={collection.name}
      consequence="will be permanently deleted. Its items won't be deleted; they just won't be in this collection anymore."
      onConfirm={() => deleteCollection(collection.id)}
      successMessage="Collection deleted"
      failureMessage="Couldn't delete the collection."
      onDeleted={handleDeleted}
    />
  );
}
