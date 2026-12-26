import { beforeEach, describe, expect, it, vi } from "vitest";

// R2 and the item query are mocked, so nothing is stored.
vi.mock("@/lib/db/item-files", () => ({ createFileItem: vi.fn() }));
vi.mock("@/lib/db/plan-limits", () => ({ requireItemAllowed: vi.fn() }));
vi.mock("@/lib/r2", () => ({ putR2Object: vi.fn(), deleteR2ObjectsQuietly: vi.fn() }));

const { createFileItem } = await import("@/lib/db/item-files");
const { requireItemAllowed } = await import("@/lib/db/plan-limits");
const { PlanLimitError } = await import("@/lib/plan-limits");
const { deleteR2ObjectsQuietly, putR2Object } = await import("@/lib/r2");
const { ItemFieldError } = await import("@/lib/items");
const { uploadFileItem } = await import("./item-uploads");

function uploadForm(overrides: Record<string, string | File | null> = {}, tags = ["arch", " arch "]) {
  const values: Record<string, string | File | null> = {
    typeName: "image",
    title: " Diagram ",
    description: "",
    file: new File(["png-bytes"], "dia gram.PNG", { type: "image/png" }),
    ...overrides,
  };
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value !== null) formData.set(key, value);
  }
  tags.forEach((tag) => formData.append("tags", tag));
  ["col-1", "col-2"].forEach((id) => formData.append("collectionIds", id));
  return formData;
}

describe("uploadFileItem", () => {
  beforeEach(() => {
    vi.mocked(requireItemAllowed).mockResolvedValue(undefined);
    vi.mocked(putR2Object).mockResolvedValue(undefined);
    vi.mocked(createFileItem).mockResolvedValue({ id: "item-1" });
  });

  it("stores the file under the user and creates the item", async () => {
    const result = await uploadFileItem("user-1", uploadForm());

    expect(result).toEqual({ success: true, data: { id: "item-1" }, error: null, status: 201 });
    const [key, body, contentType] = vi.mocked(putR2Object).mock.calls[0]!;
    expect(key).toMatch(/^users\/user-1\/[0-9a-f-]{36}\.png$/);
    expect(new TextDecoder().decode(body)).toBe("png-bytes");
    expect(contentType).toBe("image/png");
    expect(createFileItem).toHaveBeenCalledWith(
      "user-1",
      {
        typeName: "image",
        title: "Diagram",
        description: null,
        tags: ["arch"],
        collectionIds: ["col-1", "col-2"],
      },
      { key, name: "dia gram.PNG", size: 9 }
    );
  });

  it("stores the type that matches the extension, not the reported one", async () => {
    const file = new File(["a = 1"], "config.toml", { type: "application/octet-stream" });
    await uploadFileItem("user-1", uploadForm({ typeName: "file", file }));
    expect(vi.mocked(putR2Object).mock.calls[0]![2]).toBe("application/toml");
  });

  it.each([["snippet"], [null]])("rejects the %s type", async (typeName) => {
    const result = await uploadFileItem("user-1", uploadForm({ typeName }));
    expect(result).toMatchObject({ success: false, error: "Choose a file or image type", status: 400 });
    expect(putR2Object).not.toHaveBeenCalled();
  });

  it("requires a file", async () => {
    const result = await uploadFileItem("user-1", uploadForm({ file: null }));
    expect(result).toMatchObject({ success: false, error: "Choose a file to upload", status: 400 });
  });

  it("validates the form fields", async () => {
    const result = await uploadFileItem("user-1", uploadForm({ title: " " }));
    expect(result).toMatchObject({ success: false, error: "Title is required", status: 400 });
    expect(putR2Object).not.toHaveBeenCalled();
  });

  it("rejects a file that breaks the type's rules", async () => {
    const file = new File(["%PDF"], "spec.pdf", { type: "application/pdf" });
    const result = await uploadFileItem("user-1", uploadForm({ file }));
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/^Unsupported file type/);
    expect(putR2Object).not.toHaveBeenCalled();
  });

  it("refuses an upload the plan doesn't allow before storing it", async () => {
    vi.mocked(requireItemAllowed).mockRejectedValue(new PlanLimitError("Pro only"));
    const result = await uploadFileItem("user-1", uploadForm());
    expect(requireItemAllowed).toHaveBeenCalledWith("user-1", "image");
    expect(result).toMatchObject({ success: false, error: "Pro only", status: 403 });
    expect(putR2Object).not.toHaveBeenCalled();
  });

  it("deletes the stored file when the limit was reached during the upload", async () => {
    vi.mocked(createFileItem).mockRejectedValue(new PlanLimitError("Limit reached"));
    const result = await uploadFileItem("user-1", uploadForm());
    expect(result).toMatchObject({ success: false, error: "Limit reached", status: 403 });
    expect(deleteR2ObjectsQuietly).toHaveBeenCalledOnce();
  });

  it("returns a 500 without creating the item when R2 fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(putR2Object).mockRejectedValue(new Error("R2 down"));
    const result = await uploadFileItem("user-1", uploadForm());
    expect(result).toMatchObject({ success: false, status: 500 });
    expect(createFileItem).not.toHaveBeenCalled();
  });

  it("returns a field error's message and deletes the stored file", async () => {
    vi.mocked(createFileItem).mockRejectedValue(new ItemFieldError("Collection is gone"));
    const result = await uploadFileItem("user-1", uploadForm());
    expect(result).toMatchObject({ success: false, error: "Collection is gone", status: 400 });
    const key = vi.mocked(putR2Object).mock.calls[0]![0];
    expect(deleteR2ObjectsQuietly).toHaveBeenCalledWith([key]);
  });

  it("deletes the stored file when the item can't be created", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(createFileItem).mockRejectedValue(new Error("db down"));
    const result = await uploadFileItem("user-1", uploadForm());
    expect(result).toMatchObject({
      success: false,
      error: "Something went wrong. Please try again.",
      status: 500,
    });
    const key = vi.mocked(putR2Object).mock.calls[0]![0];
    expect(deleteR2ObjectsQuietly).toHaveBeenCalledWith([key]);
  });
});
