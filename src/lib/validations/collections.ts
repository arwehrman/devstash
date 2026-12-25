import { z } from "zod";

import { optionalText } from "@/lib/validations/text";

export const CREATE_COLLECTION_SCHEMA = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
  description: optionalText(2000, "Description is too long"),
});

export type CreateCollectionData = z.output<typeof CREATE_COLLECTION_SCHEMA>;
