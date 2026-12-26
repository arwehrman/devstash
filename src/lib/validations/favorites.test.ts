import { describe, expect, it } from "vitest";

import { IS_FAVORITE_SCHEMA } from "./favorites";

describe("IS_FAVORITE_SCHEMA", () => {
  it("only accepts booleans", () => {
    expect(IS_FAVORITE_SCHEMA.parse(true)).toBe(true);
    expect(IS_FAVORITE_SCHEMA.parse(false)).toBe(false);
    for (const value of ["true", 1, null, undefined]) {
      expect(IS_FAVORITE_SCHEMA.safeParse(value).success).toBe(false);
    }
  });
});
