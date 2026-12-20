import { describe, expect, it } from "vitest";
import { z } from "zod";

import { getFirstIssueMessage } from "@/lib/validations/errors";

describe("getFirstIssueMessage", () => {
  it("returns the first issue's message", () => {
    const schema = z.object({
      title: z.string().min(1, "Title is required"),
      url: z.string().min(1, "URL is required"),
    });
    const parsed = schema.safeParse({ title: "", url: "" });

    expect(parsed.success).toBe(false);
    expect(getFirstIssueMessage(parsed.error!)).toBe("Title is required");
  });

  it("falls back to a generic message when there are no issues", () => {
    expect(getFirstIssueMessage(new z.ZodError([]))).toBe("Invalid input");
  });
});
