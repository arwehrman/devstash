import { describe, expect, it } from "vitest";

import {
  buildFileKey,
  canServeInline,
  checkUpload,
  formatFileSize,
  getContentDisposition,
  getContentTypeForKey,
  getFileExtension,
  getUploadAccept,
  isFileItemType,
  sanitizeFileName,
} from "./uploads";

const MB = 1024 * 1024;

describe("isFileItemType", () => {
  it("is true only for file and image", () => {
    expect(isFileItemType("file")).toBe(true);
    expect(isFileItemType("image")).toBe(true);
    expect(isFileItemType("snippet")).toBe(false);
    expect(isFileItemType("link")).toBe(false);
  });
});

describe("getFileExtension", () => {
  it("returns the lowercase extension after the last dot", () => {
    expect(getFileExtension("Photo.PNG")).toBe("png");
    expect(getFileExtension("archive.tar.json")).toBe("json");
  });

  it("returns an empty string without an extension or for dotfiles", () => {
    expect(getFileExtension("Makefile")).toBe("");
    expect(getFileExtension(".env")).toBe("");
  });
});

describe("checkUpload", () => {
  it("accepts an allowed image and returns its stored content type", () => {
    expect(checkUpload("image", { name: "a.jpg", size: MB, type: "image/jpeg" })).toEqual({
      ok: true,
      extension: "jpg",
      contentType: "image/jpeg",
    });
  });

  it("uses the extension's type when the browser reports none or a generic one", () => {
    for (const type of ["", "application/octet-stream"]) {
      expect(checkUpload("file", { name: "config.toml", size: 10, type })).toMatchObject({
        ok: true,
        contentType: "application/toml",
      });
    }
  });

  it("accepts each listed MIME type for its extension", () => {
    expect(checkUpload("file", { name: "a.yaml", size: 10, type: "text/yaml" }).ok).toBe(true);
    expect(checkUpload("file", { name: "a.xml", size: 10, type: "text/xml" }).ok).toBe(true);
    expect(checkUpload("file", { name: "a.ini", size: 10, type: "text/plain" }).ok).toBe(true);
  });

  it("enforces 5 MB for images and 10 MB for files", () => {
    expect(checkUpload("image", { name: "a.png", size: 5 * MB, type: "image/png" }).ok).toBe(true);
    expect(checkUpload("image", { name: "a.png", size: 5 * MB + 1, type: "image/png" })).toEqual({
      ok: false,
      error: "Image must be 5.0 MB or smaller",
    });
    expect(checkUpload("file", { name: "a.pdf", size: 10 * MB, type: "application/pdf" }).ok).toBe(true);
    expect(checkUpload("file", { name: "a.pdf", size: 10 * MB + 1, type: "application/pdf" })).toEqual({
      ok: false,
      error: "File must be 10.0 MB or smaller",
    });
  });

  it("rejects empty files", () => {
    expect(checkUpload("file", { name: "a.txt", size: 0, type: "text/plain" })).toEqual({
      ok: false,
      error: "File is empty",
    });
  });

  it("rejects extensions not allowed for the type", () => {
    const result = checkUpload("image", { name: "a.pdf", size: 10, type: "application/pdf" });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/^Unsupported file type\. Allowed: \.png/);
    expect(checkUpload("file", { name: "run.sh", size: 10, type: "" }).ok).toBe(false);
    expect(checkUpload("file", { name: "noext", size: 10, type: "text/plain" }).ok).toBe(false);
  });

  it("rejects a MIME type that doesn't belong to the type", () => {
    expect(checkUpload("image", { name: "a.png", size: 10, type: "text/html" }).ok).toBe(false);
    expect(checkUpload("file", { name: "a.txt", size: 10, type: "image/png" }).ok).toBe(false);
  });
});

describe("getUploadAccept", () => {
  it("lists extensions and MIME types", () => {
    const accept = getUploadAccept("image").split(",");
    expect(accept).toContain(".svg");
    expect(accept).toContain("image/webp");
    expect(accept).not.toContain(".pdf");
  });
});

describe("formatFileSize", () => {
  it("formats bytes, KB and MB", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(formatFileSize(2.5 * MB)).toBe("2.5 MB");
  });
});

describe("sanitizeFileName", () => {
  it("drops folder paths and control characters", () => {
    expect(sanitizeFileName("../../etc/passwd.txt")).toBe("passwd.txt");
    expect(sanitizeFileName("C:\\Users\\me\\notes.md")).toBe("notes.md");
    expect(sanitizeFileName("a\u0000b\nc.txt")).toBe("abc.txt");
  });

  it("falls back to 'file' for an empty name", () => {
    expect(sanitizeFileName("  ")).toBe("file");
    expect(sanitizeFileName("dir/")).toBe("file");
  });

  it("caps long names at 255 characters and keeps the extension", () => {
    const name = sanitizeFileName(`${"a".repeat(300)}.json`);
    expect(name).toHaveLength(255);
    expect(name.endsWith(".json")).toBe(true);
  });
});

describe("buildFileKey", () => {
  it("groups files under the user", () => {
    expect(buildFileKey("user-1", "png", "abc")).toBe("users/user-1/abc.png");
  });
});

describe("canServeInline", () => {
  it("allows raster images only, never SVG", () => {
    expect(canServeInline("image/png")).toBe(true);
    expect(canServeInline("image/webp")).toBe(true);
    expect(canServeInline("image/svg+xml")).toBe(false);
    expect(canServeInline("application/pdf")).toBe(false);
    expect(canServeInline("text/plain")).toBe(false);
  });
});

describe("getContentTypeForKey", () => {
  it("maps the key's extension to its stored type", () => {
    expect(getContentTypeForKey("users/u/a.svg")).toBe("image/svg+xml");
    expect(getContentTypeForKey("users/u/a.md")).toBe("text/markdown");
  });

  it("falls back to a binary type for unknown extensions", () => {
    expect(getContentTypeForKey("users/u/a.exe")).toBe("application/octet-stream");
  });
});

describe("getContentDisposition", () => {
  it("is an attachment by default and inline on request", () => {
    expect(getContentDisposition("a.png")).toMatch(/^attachment; /);
    expect(getContentDisposition("a.png", true)).toMatch(/^inline; /);
  });

  it("escapes quotes and non-ASCII in the fallback and encodes the UTF-8 name", () => {
    expect(getContentDisposition('ré"sumé.pdf')).toBe(
      `attachment; filename="r__sum_.pdf"; filename*=UTF-8''r%C3%A9%22sum%C3%A9.pdf`
    );
  });

  it("encodes characters encodeURIComponent leaves alone", () => {
    expect(getContentDisposition("it's (1).txt")).toContain("filename*=UTF-8''it%27s%20%281%29.txt");
  });
});
