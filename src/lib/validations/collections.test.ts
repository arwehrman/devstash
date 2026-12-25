import { describe, expect, it } from "vitest";

import { COLLECTION_ID_SCHEMA, CREATE_COLLECTION_SCHEMA } from "./collections";

describe("CREATE_COLLECTION_SCHEMA", () => {
  it("trims the name and description", () => {
    expect(
      CREATE_COLLECTION_SCHEMA.parse({ name: "  React ", description: " Hooks " })
    ).toEqual({ name: "React", description: "Hooks" });
  });

  it.each([undefined, null, "", "   "])("turns a %j description into null", (description) => {
    expect(CREATE_COLLECTION_SCHEMA.parse({ name: "React", description }).description).toBeNull();
  });

  it.each([
    ["a blank name", { name: "  " }, "Name is required"],
    ["a name over 100 characters", { name: "a".repeat(101) }, "Name is too long"],
    [
      "a description over 2,000 characters",
      { name: "React", description: "a".repeat(2001) },
      "Description is too long",
    ],
  ])("rejects %s", (_label, input, message) => {
    expect(CREATE_COLLECTION_SCHEMA.safeParse(input).error?.issues[0]?.message).toBe(message);
  });
});

describe("COLLECTION_ID_SCHEMA", () => {
  it("accepts an id and rejects values that can't be one", () => {
    expect(COLLECTION_ID_SCHEMA.parse("col-1")).toBe("col-1");
    for (const value of ["", " ", "a".repeat(101), null, { not: "" }]) {
      expect(COLLECTION_ID_SCHEMA.safeParse(value).success).toBe(false);
    }
  });
});
