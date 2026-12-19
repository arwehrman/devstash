"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, X } from "lucide-react";
import { toast } from "sonner";

import { updateItem } from "@/actions/items";
import { FormMessage } from "@/components/auth/FormMessage";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { ItemFormField } from "@/components/items/ItemFormField";
import { ItemCollectionsSection, ItemDatesSection } from "@/components/items/ItemSections";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  getCodeFallbackLanguage,
  getEditableItemFields,
  isCodeItemType,
  parseTagInput,
} from "@/lib/items";
import type { ItemDetail } from "@/types/items";

interface ItemEditFormProps {
  item: ItemDetail;
  onCancel: () => void;
  onSaved: (item: ItemDetail) => void;
}

// Inline edit mode for the item drawer: Save/Cancel replace the action bar and fields become inputs.
export function ItemEditForm({ item, onCancel, onSaved }: ItemEditFormProps) {
  const router = useRouter();
  const id = useId();
  const editable = getEditableItemFields(item.type.name);
  const [title, setTitle] = useState(item.title);
  const [description, setDescription] = useState(item.description ?? "");
  const [content, setContent] = useState(item.content ?? "");
  const [language, setLanguage] = useState(item.language ?? "");
  const [url, setUrl] = useState(item.url ?? "");
  const [tags, setTags] = useState(item.tags.join(", "));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await updateItem(item.id, {
        title,
        description,
        tags: parseTagInput(tags),
        ...(editable.content && { content }),
        ...(editable.language && { language }),
        ...(editable.url && { url }),
      });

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

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-end gap-2 border-b px-6 pb-4">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={pending}>
          <X />
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={pending || !title.trim()}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          Save
        </Button>
      </div>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-6">
        {error && <FormMessage variant="error">{error}</FormMessage>}

        <ItemFormField label="Title" htmlFor={`${id}-title`}>
          <Input
            id={`${id}-title`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            maxLength={200}
            aria-invalid={!title.trim() || undefined}
          />
        </ItemFormField>

        <ItemFormField label="Description" htmlFor={`${id}-description`}>
          <Textarea
            id={`${id}-description`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
          />
        </ItemFormField>

        {editable.content && (
          <ItemFormField
            label="Content"
            htmlFor={isCodeItemType(item.type.name) ? undefined : `${id}-content`}
          >
            {isCodeItemType(item.type.name) ? (
              <CodeEditor
                value={content}
                onChange={setContent}
                language={language}
                fallbackLanguage={getCodeFallbackLanguage(item.type.name)}
                ariaLabel="Content"
              />
            ) : (
              <Textarea
                id={`${id}-content`}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                rows={10}
                spellCheck={false}
                className="max-h-96 font-mono text-xs md:text-xs"
              />
            )}
          </ItemFormField>
        )}

        {editable.language && (
          <ItemFormField label="Language" htmlFor={`${id}-language`}>
            <Input
              id={`${id}-language`}
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              placeholder="e.g. typescript"
            />
          </ItemFormField>
        )}

        {editable.url && (
          <ItemFormField label="URL" htmlFor={`${id}-url`}>
            <Input
              id={`${id}-url`}
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://"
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

        <ItemCollectionsSection item={item} />
        <ItemDatesSection item={item} />
      </div>
    </form>
  );
}
