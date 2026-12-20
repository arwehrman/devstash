"use client";

import { useId, useState, useTransition, type TransitionStartFunction } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { createItem } from "@/actions/items";
import { FormMessage } from "@/components/auth/FormMessage";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { MarkdownEditor } from "@/components/editor/MarkdownEditor";
import { FileUpload } from "@/components/items/FileUpload";
import { ItemFormField } from "@/components/items/ItemFormField";
import { ItemTypePicker } from "@/components/items/ItemTypePicker";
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
import {
  CREATABLE_ITEM_TYPE_NAMES,
  getCodeFallbackLanguage,
  getEditableItemFields,
  isCodeItemType,
  parseTagInput,
  type CreatableItemTypeName,
} from "@/lib/items";
import { postUpload } from "@/lib/upload-request";
import { isFileItemType } from "@/lib/uploads";
import type { DashboardItemType } from "@/types/items";

interface CreateItemDialogProps {
  itemTypes: DashboardItemType[];
}

// "New Item" button and dialog. The form unmounts on close, so each opening starts empty.
export function CreateItemDialog({ itemTypes }: CreateItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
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
          <DialogDescription>Choose a type, then fill in the details.</DialogDescription>
        </DialogHeader>
        <CreateItemForm
          types={creatableTypes}
          pending={pending}
          startTransition={startTransition}
          onCreated={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

interface CreateItemFormProps {
  types: DashboardItemType[];
  pending: boolean;
  startTransition: TransitionStartFunction;
  onCreated: () => void;
}

function CreateItemForm({ types, pending, startTransition, onCreated }: CreateItemFormProps) {
  const router = useRouter();
  const id = useId();
  const [typeName, setTypeName] = useState<CreatableItemTypeName>("snippet");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [language, setLanguage] = useState("");
  const [url, setUrl] = useState("");
  const [tags, setTags] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fields = getEditableItemFields(typeName);
  const isFileType = isFileItemType(typeName);
  const canSubmit = title.trim() && (!fields.url || url.trim()) && (!isFileType || file);

  function handleTypeChange(next: CreatableItemTypeName) {
    setTypeName(next);
    // A file chosen for one type may not be allowed for the other.
    setFile(null);
  }

  // File and image items go to the upload route with the file; the rest use createItem.
  function submitItem() {
    if (isFileType && file) {
      const formData = new FormData();
      formData.set("typeName", typeName);
      formData.set("title", title);
      formData.set("description", description);
      parseTagInput(tags).forEach((tag) => formData.append("tags", tag));
      formData.set("file", file);
      setProgress(0);
      return postUpload("/api/items/upload", formData, setProgress);
    }

    // Only send the fields shown for the selected type.
    return createItem({
      typeName,
      title,
      description,
      tags: parseTagInput(tags),
      ...(fields.content && { content }),
      ...(fields.language && { language }),
      ...(fields.url && { url }),
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await submitItem();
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

      <ItemTypePicker types={types} value={typeName} onChange={handleTypeChange} disabled={pending} />

      <ItemFormField label="Title" htmlFor={`${id}-title`}>
        <Input
          id={`${id}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={200}
          autoFocus
        />
      </ItemFormField>

      <ItemFormField label="Description" htmlFor={`${id}-description`}>
        <Textarea
          id={`${id}-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={2}
        />
      </ItemFormField>

      {isFileType && (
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
      )}

      {fields.content && (
        <ItemFormField
          label="Content"
          htmlFor={isCodeItemType(typeName) ? undefined : `${id}-content`}
        >
          {isCodeItemType(typeName) ? (
            <CodeEditor
              value={content}
              onChange={setContent}
              language={language}
              fallbackLanguage={getCodeFallbackLanguage(typeName)}
              ariaLabel="Content"
            />
          ) : (
            <MarkdownEditor id={`${id}-content`} value={content} onChange={setContent} />
          )}
        </ItemFormField>
      )}

      {fields.language && (
        <ItemFormField label="Language" htmlFor={`${id}-language`}>
          <Input
            id={`${id}-language`}
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            placeholder="e.g. typescript"
          />
        </ItemFormField>
      )}

      {fields.url && (
        <ItemFormField label="URL" htmlFor={`${id}-url`}>
          <Input
            id={`${id}-url`}
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://"
            required
          />
        </ItemFormField>
      )}

      <ItemFormField label="Tags" htmlFor={`${id}-tags`} hint="Separate tags with commas">
        <Input
          id={`${id}-tags`}
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          placeholder="react, hooks"
        />
      </ItemFormField>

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
