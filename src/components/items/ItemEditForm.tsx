"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, X } from "lucide-react";
import { toast } from "sonner";

import { updateItem } from "@/actions/items";
import { FormMessage } from "@/components/auth/FormMessage";
import { ItemFormFields } from "@/components/items/ItemFormFields";
import { ItemDatesSection } from "@/components/items/ItemSections";
import { Button } from "@/components/ui/button";
import { settleAction } from "@/lib/action-result";
import {
  getItemFormPayload,
  hasRequiredItemFields,
  toItemFormValues,
  withItemCollections,
  type ItemFormChangeHandler,
  type ItemFormValues,
} from "@/lib/items";
import type { ItemCollectionSummary, ItemDetail } from "@/types/items";

interface ItemEditFormProps {
  item: ItemDetail;
  collections: ItemCollectionSummary[];
  onCancel: () => void;
  onSaved: (item: ItemDetail) => void;
}

// Inline edit mode for the item drawer: Save/Cancel replace the action bar and fields become inputs.
export function ItemEditForm({ item, collections, onCancel, onSaved }: ItemEditFormProps) {
  const router = useRouter();
  const typeName = item.type.name;
  const [values, setValues] = useState<ItemFormValues>(() => toItemFormValues(item));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleChange: ItemFormChangeHandler = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await settleAction(
        updateItem(item.id, getItemFormPayload(typeName, values)),
        "Couldn't save the item."
      );

      if (!result.success || !result.data) {
        const message = result.error ?? "Couldn't save the item.";
        setError(message);
        toast.error(message);
        return;
      }

      toast.success("Item saved");
      onSaved(result.data);
      // Refresh the server-rendered card lists behind the drawer.
      router.refresh();
    });
  }

  const canSave = hasRequiredItemFields(typeName, values);

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-end gap-2 border-b px-6 pb-4">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={pending}>
          <X />
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={pending || !canSave}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          Save
        </Button>
      </div>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-6">
        {error && <FormMessage variant="error">{error}</FormMessage>}

        <ItemFormFields
          typeName={typeName}
          values={values}
          collections={withItemCollections(collections, item.collections)}
          onChange={handleChange}
          markInvalid
        />

        <ItemDatesSection item={item} />
      </div>
    </form>
  );
}
