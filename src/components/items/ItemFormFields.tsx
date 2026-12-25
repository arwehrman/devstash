import { useId } from "react";

import { CodeEditor, MarkdownEditor } from "@/components/editor/LazyEditors";
import { CollectionPicker } from "@/components/items/CollectionPicker";
import { ItemFormField } from "@/components/items/ItemFormField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  getCodeFallbackLanguage,
  getEditableItemFields,
  isCodeItemType,
  type ItemFormChangeHandler,
  type ItemFormValues,
} from "@/lib/items";
import type { ItemCollectionSummary } from "@/types/items";

interface ItemFormFieldsProps {
  typeName: string;
  values: ItemFormValues;
  collections: ItemCollectionSummary[];
  onChange: ItemFormChangeHandler;
  // Marks a blank title or URL as invalid. Off for the create form, which opens blank.
  markInvalid?: boolean;
  autoFocusTitle?: boolean;
  descriptionRows?: number;
  // Rendered after Description, e.g. the create form's file picker.
  extraFields?: React.ReactNode;
}

// Title, description, type-specific fields (content, language, URL), tags and collections,
// shared by the item create and edit forms. Which fields show comes from getEditableItemFields.
export function ItemFormFields({
  typeName,
  values,
  collections,
  onChange,
  markInvalid = false,
  autoFocusTitle = false,
  descriptionRows = 3,
  extraFields,
}: ItemFormFieldsProps) {
  const id = useId();
  const fields = getEditableItemFields(typeName);
  const isCode = isCodeItemType(typeName);
  const invalid = (value: string) => (markInvalid && !value.trim()) || undefined;

  return (
    <>
      <ItemFormField label="Title" htmlFor={`${id}-title`}>
        <Input
          id={`${id}-title`}
          value={values.title}
          onChange={(event) => onChange("title", event.target.value)}
          required
          maxLength={200}
          autoFocus={autoFocusTitle}
          aria-invalid={invalid(values.title)}
        />
      </ItemFormField>

      <ItemFormField label="Description" htmlFor={`${id}-description`}>
        <Textarea
          id={`${id}-description`}
          value={values.description}
          onChange={(event) => onChange("description", event.target.value)}
          rows={descriptionRows}
        />
      </ItemFormField>

      {extraFields}

      {fields.content && (
        <ItemFormField label="Content" htmlFor={isCode ? undefined : `${id}-content`}>
          {isCode ? (
            <CodeEditor
              value={values.content}
              onChange={(value) => onChange("content", value)}
              language={values.language}
              fallbackLanguage={getCodeFallbackLanguage(typeName)}
              ariaLabel="Content"
            />
          ) : (
            <MarkdownEditor
              id={`${id}-content`}
              value={values.content}
              onChange={(value) => onChange("content", value)}
            />
          )}
        </ItemFormField>
      )}

      {fields.language && (
        <ItemFormField label="Language" htmlFor={`${id}-language`}>
          <Input
            id={`${id}-language`}
            value={values.language}
            onChange={(event) => onChange("language", event.target.value)}
            placeholder="e.g. typescript"
          />
        </ItemFormField>
      )}

      {fields.url && (
        <ItemFormField label="URL" htmlFor={`${id}-url`}>
          <Input
            id={`${id}-url`}
            type="url"
            value={values.url}
            onChange={(event) => onChange("url", event.target.value)}
            placeholder="https://"
            required
            aria-invalid={invalid(values.url)}
          />
        </ItemFormField>
      )}

      <ItemFormField label="Tags" htmlFor={`${id}-tags`} hint="Separate tags with commas">
        <Input
          id={`${id}-tags`}
          value={values.tags}
          onChange={(event) => onChange("tags", event.target.value)}
          placeholder="react, hooks"
        />
      </ItemFormField>

      <ItemFormField
        label="Collections"
        htmlFor={collections.length > 0 ? `${id}-collections` : undefined}
      >
        <CollectionPicker
          id={`${id}-collections`}
          collections={collections}
          selectedIds={values.collectionIds}
          onChange={(ids) => onChange("collectionIds", ids)}
        />
      </ItemFormField>
    </>
  );
}
