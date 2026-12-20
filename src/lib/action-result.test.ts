import { describe, expect, it } from "vitest";

import { actionError } from "@/lib/action-result";

describe("actionError", () => {
  it("builds a failed result with no data", () => {
    expect(actionError("Nope")).toEqual({ success: false, data: null, error: "Nope" });
  });
});
