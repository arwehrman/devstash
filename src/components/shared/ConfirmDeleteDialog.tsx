"use client";

import { useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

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
import { useActionError } from "@/hooks/use-action-error";
import type { ActionResult } from "@/types/actions";

interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  // Name of what's being deleted, quoted at the start of the description.
  name: string;
  // Finishes the sentence that starts with the name, e.g. "will be permanently deleted."
  consequence: string;
  onConfirm: () => Promise<ActionResult<unknown>>;
  successMessage: string;
  failureMessage: string;
  // Runs after a successful delete, before the page is refreshed.
  onDeleted?: () => void;
  // An AlertDialogTrigger, for dialogs that have their own button.
  trigger?: ReactNode;
}

export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  name,
  consequence,
  onConfirm,
  successMessage,
  failureMessage,
  onDeleted,
  trigger,
}: ConfirmDeleteDialogProps) {
  const router = useRouter();
  const { error, clearError, run } = useActionError();
  const [pending, startTransition] = useTransition();

  function handleOpenChange(next: boolean) {
    // Keep the dialog open while the delete is running.
    if (pending) return;
    clearError();
    onOpenChange(next);
  }

  function handleDelete() {
    clearError();

    startTransition(async () => {
      const result = await run(onConfirm(), failureMessage);
      if (!result) return;

      onOpenChange(false);
      toast.success(successMessage);
      onDeleted?.();
      // Also updates the lists, stats and sidebar, which a navigation alone keeps as they were.
      router.refresh();
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      {trigger}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            &ldquo;<span className="wrap-anywhere">{name}</span>&rdquo; {consequence}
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
