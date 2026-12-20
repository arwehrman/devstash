import { describe, expect, it } from "vitest";

import { toUploadResult } from "./upload-request";

describe("toUploadResult", () => {
  it("returns a successful result from the route", () => {
    const body = { success: true, data: { id: "item-1" }, error: null };
    expect(toUploadResult(201, body)).toEqual(body);
  });

  it("returns the route's error message", () => {
    const body = { success: false, data: null, error: "Image must be 5.0 MB or smaller" };
    expect(toUploadResult(400, body)).toEqual(body);
  });

  it("explains a 413 from the host, which has no JSON body", () => {
    expect(toUploadResult(413, null)).toEqual({ success: false, data: null, error: "File is too large" });
  });

  it("falls back to a generic error for unexpected responses", () => {
    const generic = { success: false, data: null, error: "Couldn't upload the file. Please try again." };
    expect(toUploadResult(502, "Bad gateway")).toEqual(generic);
    expect(toUploadResult(500, { success: true, data: { id: "x" }, error: null })).toEqual(generic);
  });
});
