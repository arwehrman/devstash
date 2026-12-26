import { z } from "zod";

import { CREATABLE_ITEM_TYPE_NAMES } from "@/lib/items";
import { FILE_ITEM_TYPE_NAMES, isFileItemType } from "@/lib/uploads";
import { optionalText } from "@/lib/validations/text";

// Item ids are cuids; this only rejects values that can't be one.
export const ITEM_ID_SCHEMA = z.string().trim().min(1).max(100);

export const UPDATE_ITEM_SCHEMA = z.object({
  title: z.string().trim().min(1, "Title is required").max(200, "Title is too long"),
  description: optionalText(2000, "Description is too long"),
  // Content isn't trimmed: leading indentation matters in code.
  content: optionalText(100_000, "Content is too long", { trim: false }),
  language: optionalText(50, "Language is too long"),
  url: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value || null)
    .pipe(
      z
        .url({ protocol: /^https?$/, message: "Enter a valid http(s) URL" })
        .max(2000, "URL is too long")
        .nullable()
    ),
  tags: z
    .array(z.string().trim().min(1, "Tags can't be empty").max(50, "Tags must be 50 characters or less"))
    .max(20, "Use 20 tags or fewer")
    .transform((tags) => [...new Set(tags)]),
  // Whether the collections belong to the user is checked in the query.
  collectionIds: z
    .array(z.string().trim().min(1).max(100), { message: "Choose valid collections" })
    .max(100, "Use 100 collections or fewer")
    .transform((ids) => [...new Set(ids)]),
});

export type UpdateItemData = z.output<typeof UPDATE_ITEM_SCHEMA>;

export const CREATE_ITEM_SCHEMA = UPDATE_ITEM_SCHEMA.extend({
  typeName: z.enum(CREATABLE_ITEM_TYPE_NAMES, { message: "Choose an item type" }),
})
  .refine((data) => !isFileItemType(data.typeName), {
    message: "Upload a file to create this item",
    path: ["typeName"],
  })
  .refine((data) => data.typeName !== "link" || data.url !== null, {
    message: "URL is required",
    path: ["url"],
  });

export type CreateItemData = z.output<typeof CREATE_ITEM_SCHEMA>;

// The form fields sent with an upload. Content, language and URL don't apply to files.
export const UPLOAD_ITEM_SCHEMA = UPDATE_ITEM_SCHEMA.pick({
  title: true,
  description: true,
  tags: true,
  collectionIds: true,
}).extend({
  typeName: z.enum(FILE_ITEM_TYPE_NAMES, { message: "Choose a file or image type" }),
});

export type UploadItemData = z.output<typeof UPLOAD_ITEM_SCHEMA>;

// The wanted state, not "flip it", so an outdated tab or a double click can't save the opposite.
export const IS_PINNED_SCHEMA = z.boolean({ message: "Choose a valid pin state" });
