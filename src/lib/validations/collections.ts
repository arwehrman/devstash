import { z } from "zod";

import { optionalText } from "@/lib/validations/text";

export const CREATE_COLLECTION_SCHEMA = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
  description: optionalText(2000, "Description is too long"),
});

// Editing covers the same fields with the same rules.
export const UPDATE_COLLECTION_SCHEMA = CREATE_COLLECTION_SCHEMA;

// Collection ids are cuids; this only rejects values that can't be one.
export const COLLECTION_ID_SCHEMA = z.string().trim().min(1).max(100);

export type CreateCollectionData = z.output<typeof CREATE_COLLECTION_SCHEMA>;
export type UpdateCollectionData = z.output<typeof UPDATE_COLLECTION_SCHEMA>;
