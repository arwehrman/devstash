import { z } from "zod";

// Optional text: missing, null or whitespace-only all become null.
export function optionalText(max: number, message: string, { trim = true } = {}) {
  return z
    .string()
    .max(max, message)
    .nullish()
    .transform((value) => {
      if (!value?.trim()) return null;
      return trim ? value.trim() : value;
    });
}
