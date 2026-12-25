"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteItem } from "@/actions/items";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { settleAction } from "@/lib/action-result";

interface DeleteItemDialogProps {
  itemId: string;
  itemTitle: string;
  onDeleted: (itemId: string) => void;
}

export function DeleteItemDialog({ itemId, itemTitle, onDeleted }: DeleteItemDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleOpenChange(next: boolean) {
    // Keep the dialog open while the delete is running.
    if (pending) return;
    setOpen(next);
    if (next) setError(null);
  }

  function handleDelete() {
    setError(null);

    startTransition(async () => {
      const result = await settleAction(deleteItem(itemId), "Couldn't delete the item.");

      if (!result.success) {
        const message = result.error ?? "Couldn't delete the item.";
        setError(message);
        toast.error(message);
        return;
      }

      setOpen(false);
      toast.success("Item deleted");
      onDeleted(itemId);
      // Refresh the server-rendered lists, stats and sidebar counts behind the drawer.
      router.refresh();
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:text-destructive"
          />
        }
      >
        <Trash2 />
        <span className="sr-only">Delete</span>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this item?</AlertDialogTitle>
          <AlertDialogDescription>
            &ldquo;<span className="break-words">{itemTitle}</span>&rdquo; will be permanently
            deleted and removed from its collections. This can&apos;t be undone.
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
