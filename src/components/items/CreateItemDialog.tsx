"use client";

import { useState, useTransition, type TransitionStartFunction } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { createItem } from "@/actions/items";
import { FormMessage } from "@/components/auth/FormMessage";
import { FileUpload } from "@/components/items/FileUpload";
import { ItemFormField } from "@/components/items/ItemFormField";
import { ItemFormFields } from "@/components/items/ItemFormFields";
import { ItemTypePicker } from "@/components/items/ItemTypePicker";
import { PlanLimitNotice } from "@/components/settings/PlanLimitNotice";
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
import { settleAction } from "@/lib/action-result";
import {
  CREATABLE_ITEM_TYPE_NAMES,
  EMPTY_ITEM_FORM_VALUES,
  getItemFormPayload,
  hasRequiredItemFields,
  type CreatableItemTypeName,
  type ItemFormChangeHandler,
  type ItemFormValues,
} from "@/lib/items";
import { getItemLimitMessage, type PlanUsage } from "@/lib/plan-limits";
import { postUpload } from "@/lib/upload-request";
import { isFileItemType } from "@/lib/uploads";
import type { DashboardItemType, ItemCollectionSummary } from "@/types/items";

interface CreateItemDialogProps {
  itemTypes: DashboardItemType[];
  collections: ItemCollectionSummary[];
  plan: PlanUsage;
}

// "New Item" button and dialog. The form unmounts on close, so each opening starts empty.
export function CreateItemDialog({ itemTypes, collections, plan }: CreateItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const limitMessage = getItemLimitMessage(plan.isPro, plan.itemCount);
  const creatableTypes = CREATABLE_ITEM_TYPE_NAMES.flatMap(
    (name) => itemTypes.find((type) => type.name === name) ?? []
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger render={<Button aria-label="New item" />}>
        <Plus />
        <span className="hidden sm:inline">New Item</span>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New item</DialogTitle>
          {!limitMessage && (
            <DialogDescription>Choose a type, then fill in the details.</DialogDescription>
          )}
        </DialogHeader>
        {limitMessage ? (
          <PlanLimitNotice message={limitMessage} onNavigate={() => setOpen(false)} />
        ) : (
          <CreateItemForm
            types={creatableTypes}
            collections={collections}
            isPro={plan.isPro}
            pending={pending}
            startTransition={startTransition}
            onCreated={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface CreateItemFormProps {
  types: DashboardItemType[];
  collections: ItemCollectionSummary[];
  isPro: boolean;
  pending: boolean;
  startTransition: TransitionStartFunction;
  onCreated: () => void;
}

function CreateItemForm({
  types,
  collections,
  isPro,
  pending,
  startTransition,
  onCreated,
}: CreateItemFormProps) {
  const router = useRouter();
  const [typeName, setTypeName] = useState<CreatableItemTypeName>("snippet");
  const [values, setValues] = useState<ItemFormValues>(EMPTY_ITEM_FORM_VALUES);
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isFileType = isFileItemType(typeName);
  const canSubmit = hasRequiredItemFields(typeName, values) && (!isFileType || file);

  const handleChange: ItemFormChangeHandler = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  function handleTypeChange(next: CreatableItemTypeName) {
    setTypeName(next);
    // A file chosen for one type may not be allowed for the other.
    setFile(null);
  }

  // File and image items go to the upload route with the file; the rest use createItem.
  function submitItem() {
    const payload = getItemFormPayload(typeName, values);

    if (isFileType && file) {
      const formData = new FormData();
      formData.set("typeName", typeName);
      formData.set("title", payload.title);
      formData.set("description", payload.description);
      payload.tags.forEach((tag) => formData.append("tags", tag));
      payload.collectionIds.forEach((id) => formData.append("collectionIds", id));
      formData.set("file", file);
      setProgress(0);
      return postUpload("/api/items/upload", formData, setProgress);
    }

    return createItem({ typeName, ...payload });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await settleAction(submitItem(), "Couldn't create the item.");
      setProgress(null);

      if (!result.success) {
        const message = result.error ?? "Couldn't create the item.";
        setError(message);
        toast.error(message);
        return;
      }

      toast.success("Item created");
      onCreated();
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {error && <FormMessage variant="error">{error}</FormMessage>}

      <ItemTypePicker
        types={types}
        value={typeName}
        onChange={handleTypeChange}
        isPro={isPro}
        disabled={pending}
      />

      <ItemFormFields
        typeName={typeName}
        values={values}
        collections={collections}
        onChange={handleChange}
        autoFocusTitle
        descriptionRows={2}
        extraFields={
          isFileType && (
            <ItemFormField label={typeName === "image" ? "Image" : "File"}>
              <FileUpload
                key={typeName}
                typeName={typeName}
                file={file}
                onFileChange={setFile}
                progress={progress}
                disabled={pending}
              />
            </ItemFormField>
          )
        }
      />

      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" disabled={pending} />}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={pending || !canSubmit}>
          {pending && <Loader2 className="animate-spin" />}
          {pending ? (isFileType ? "Uploading…" : "Creating…") : "Create item"}
        </Button>
      </DialogFooter>
    </form>
  );
}
