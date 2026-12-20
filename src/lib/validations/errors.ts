import type { z } from "zod";

// The message of the first failed rule, shown to the user as the form's error.
export function getFirstIssueMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}
