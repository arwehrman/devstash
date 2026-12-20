import { describe, expect, it } from "vitest";

import { toTagLinks, toTagNames } from "@/lib/db/tags";

describe("toTagLinks", () => {
  it("connects or creates each tag for the user", () => {
    expect(toTagLinks("user-1", ["react"])).toEqual([
      {
        tag: {
          connectOrCreate: {
            where: { userId_name: { userId: "user-1", name: "react" } },
            create: { userId: "user-1", name: "react" },
          },
        },
      },
    ]);
  });
});

describe("toTagNames", () => {
  it("flattens tag links to names", () => {
    expect(toTagNames([{ tag: { name: "react" } }, { tag: { name: "hooks" } }])).toEqual([
      "react",
      "hooks",
    ]);
  });
});
