import { describe, expect, it } from "vitest";

import { actionError, settleAction } from "@/lib/action-result";

describe("actionError", () => {
  it("builds a failed result with no data", () => {
    expect(actionError("Nope")).toEqual({ success: false, data: null, error: "Nope" });
  });
});

describe("settleAction", () => {
  it("passes a successful result through", async () => {
    const result = { success: true, data: { id: "1" }, error: null };
    expect(await settleAction(Promise.resolve(result), "Couldn't save the item.")).toBe(result);
  });

  it("keeps the action's own error message", async () => {
    const result = actionError("Title is required");
    expect(await settleAction(Promise.resolve(result), "Couldn't save the item.")).toBe(result);
  });

  it("turns a thrown call into a failed result", async () => {
    const call = Promise.reject(new Error("An unexpected response was received from the server."));
    expect(await settleAction(call, "Couldn't save the item.")).toEqual({
      success: false,
      data: null,
      error:
        "Couldn't save the item. Try again, or sign in again if your session has ended.",
    });
  });
});
