"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import { deleteItem } from "@/actions/items";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface DeleteItemDialogProps {
  itemId: string;
  itemTitle: string;
  onDeleted: (itemId: string) => void;
}

export function DeleteItemDialog({ itemId, itemTitle, onDeleted }: DeleteItemDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <ConfirmDeleteDialog
      open={open}
      onOpenChange={setOpen}
      title="Delete this item?"
      name={itemTitle}
      consequence="will be permanently deleted and removed from its collections. This can't be undone."
      onConfirm={() => deleteItem(itemId)}
      successMessage="Item deleted"
      failureMessage="Couldn't delete the item."
      onDeleted={() => onDeleted(itemId)}
      trigger={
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
      }
    />
  );
}
