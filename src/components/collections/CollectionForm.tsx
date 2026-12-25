"use client";

import { useId, useState, type TransitionStartFunction } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { FormMessage } from "@/components/auth/FormMessage";
import { ItemFormField } from "@/components/items/ItemFormField";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { settleAction } from "@/lib/action-result";
import type { ActionResult } from "@/types/actions";

interface CollectionFormValues {
  name: string;
  description: string;
}

interface CollectionFormProps {
  initialValues?: CollectionFormValues;
  onSubmit: (values: CollectionFormValues) => Promise<ActionResult<{ id: string }>>;
  onSaved: () => void;
  submitLabel: string;
  pendingLabel: string;
  successMessage: string;
  errorMessage: string;
  // Owned by the dialog, which can't be dismissed while saving.
  pending: boolean;
  startTransition: TransitionStartFunction;
}

// Name and description fields shared by the create and edit dialogs.
export function CollectionForm({
  initialValues = { name: "", description: "" },
  onSubmit,
  onSaved,
  submitLabel,
  pendingLabel,
  successMessage,
  errorMessage,
  pending,
  startTransition,
}: CollectionFormProps) {
  const id = useId();
  const router = useRouter();
  const [name, setName] = useState(initialValues.name);
  const [description, setDescription] = useState(initialValues.description);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await settleAction(onSubmit({ name, description }), errorMessage);

      if (!result.success) {
        const message = result.error ?? errorMessage;
        setError(message);
        toast.error(message);
        return;
      }

      toast.success(successMessage);
      onSaved();
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {error && <FormMessage variant="error">{error}</FormMessage>}

      <ItemFormField label="Name" htmlFor={`${id}-name`}>
        <Input
          id={`${id}-name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. React Patterns"
          required
          maxLength={100}
          autoFocus
        />
      </ItemFormField>

      <ItemFormField label="Description" htmlFor={`${id}-description`}>
        <Textarea
          id={`${id}-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </ItemFormField>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" disabled={pending} />}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={pending || !name.trim()}>
          {pending && <Loader2 className="animate-spin" />}
          {pending ? pendingLabel : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
