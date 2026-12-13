import { describe, expect, it } from "vitest";
import { CHANGE_PASSWORD_SCHEMA, REGISTER_SCHEMA } from "./auth";

const validRegistration = {
  name: "Ada",
  email: "  Ada@Example.COM ",
  password: "correct horse",
  confirmPassword: "correct horse",
};

function firstIssue(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.error?.issues[0]?.message;
}

describe("REGISTER_SCHEMA", () => {
  it("trims and lowercases the email", () => {
    const result = REGISTER_SCHEMA.safeParse(validRegistration);
    expect(result.success).toBe(true);
    expect(result.data?.email).toBe("ada@example.com");
  });

  it("rejects mismatched passwords", () => {
    const result = REGISTER_SCHEMA.safeParse({ ...validRegistration, confirmPassword: "nope" });
    expect(firstIssue(result)).toBe("Passwords do not match");
  });

  it("rejects passwords shorter than 8 characters", () => {
    const result = REGISTER_SCHEMA.safeParse({
      ...validRegistration,
      password: "short",
      confirmPassword: "short",
    });
    expect(firstIssue(result)).toBe("Password must be at least 8 characters");
  });

  it("rejects passwords over 72 UTF-8 bytes", () => {
    // 19 four-byte emoji = 76 bytes but only 38 UTF-16 code units.
    const password = "😀".repeat(19);
    const result = REGISTER_SCHEMA.safeParse({
      ...validRegistration,
      password,
      confirmPassword: password,
    });
    expect(firstIssue(result)).toBe("Password is too long");
  });
});

describe("CHANGE_PASSWORD_SCHEMA", () => {
  it("rejects a new password equal to the current one", () => {
    const result = CHANGE_PASSWORD_SCHEMA.safeParse({
      currentPassword: "correct horse",
      password: "correct horse",
      confirmPassword: "correct horse",
    });
    expect(firstIssue(result)).toBe("New password must be different from your current password");
  });
});
