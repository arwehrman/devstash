"use client";

import { useId, useState, useTransition, type TransitionStartFunction } from "react";
import { useRouter } from "next/navigation";
import { FolderPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { createCollection } from "@/actions/collections";
import { FormMessage } from "@/components/auth/FormMessage";
import { ItemFormField } from "@/components/items/ItemFormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

// "New Collection" button and dialog. The form unmounts on close, so each opening starts empty.
export function CreateCollectionDialog() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger render={<Button variant="outline" aria-label="New collection" />}>
        <FolderPlus />
        <span className="hidden sm:inline">New Collection</span>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New collection</DialogTitle>
          <DialogDescription>Group related items of any type.</DialogDescription>
        </DialogHeader>
        <CreateCollectionForm
          pending={pending}
          startTransition={startTransition}
          onCreated={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

interface CreateCollectionFormProps {
  pending: boolean;
  startTransition: TransitionStartFunction;
  onCreated: () => void;
}

function CreateCollectionForm({ pending, startTransition, onCreated }: CreateCollectionFormProps) {
  const id = useId();
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      // The call itself throws when the server can't be reached or the proxy redirects a
      // signed-out request to sign-in, so treat that as a failed result too.
      const result = await createCollection({ name, description }).catch(() => null);

      if (!result?.success) {
        const message =
          result?.error ?? "Couldn't create the collection. Try again, or sign in again if your session has ended.";
        setError(message);
        toast.error(message);
        return;
      }

      toast.success("Collection created");
      onCreated();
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
          {pending ? "Creating…" : "Create collection"}
        </Button>
      </DialogFooter>
    </form>
  );
}
