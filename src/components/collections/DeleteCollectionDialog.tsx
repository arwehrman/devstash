"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { deleteCollection } from "@/actions/collections";
import { FormMessage } from "@/components/auth/FormMessage";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { settleAction } from "@/lib/action-result";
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
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleOpenChange(next: boolean) {
    // Keep the dialog open while the delete is running.
    if (pending) return;
    setError(null);
    onOpenChange(next);
  }

  function handleDelete() {
    setError(null);

    startTransition(async () => {
      const result = await settleAction(
        deleteCollection(collection.id),
        "Couldn't delete the collection."
      );

      if (!result.success) {
        const message = result.error ?? "Couldn't delete the collection.";
        setError(message);
        toast.error(message);
        return;
      }

      onOpenChange(false);
      toast.success("Collection deleted");
      // Replace, so Back doesn't lead to the deleted collection's 404.
      if (redirectTo) router.replace(redirectTo);
      // Also updates the sidebar, which a navigation alone keeps as it was.
      router.refresh();
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this collection?</AlertDialogTitle>
          <AlertDialogDescription>
            &ldquo;<span className="wrap-anywhere">{collection.name}</span>&rdquo; will be
            permanently deleted. Its items won&apos;t be deleted; they just won&apos;t be in this
            collection anymore.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <FormMessage variant="error">{error}</FormMessage>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={pending} onClick={handleDelete}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
