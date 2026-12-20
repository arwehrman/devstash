// Upload rules for file and image items. Used in the browser (to reject a file before
// sending it) and on the server (where they're enforced).

export const FILE_ITEM_TYPE_NAMES = ["file", "image"] as const;

export type FileItemTypeName = (typeof FILE_ITEM_TYPE_NAMES)[number];

export function isFileItemType(typeName: string): typeName is FileItemTypeName {
  return (FILE_ITEM_TYPE_NAMES as readonly string[]).includes(typeName);
}

interface UploadRule {
  maxBytes: number;
  // Extension (lowercase, no dot) → the content type it's stored and served with.
  extensions: Record<string, string>;
  // MIME types a browser may report for these files.
  mimeTypes: string[];
}

const MB = 1024 * 1024;

export const UPLOAD_RULES: Record<FileItemTypeName, UploadRule> = {
  image: {
    maxBytes: 5 * MB,
    extensions: {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      webp: "image/webp",
      svg: "image/svg+xml",
    },
    mimeTypes: ["image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml"],
  },
  file: {
    maxBytes: 10 * MB,
    extensions: {
      pdf: "application/pdf",
      txt: "text/plain",
      md: "text/markdown",
      json: "application/json",
      yaml: "application/x-yaml",
      yml: "application/x-yaml",
      xml: "application/xml",
      csv: "text/csv",
      toml: "application/toml",
      ini: "text/plain",
    },
    mimeTypes: [
      "application/pdf",
      "text/plain",
      "text/markdown",
      "application/json",
      "application/x-yaml",
      "text/yaml",
      "application/xml",
      "text/xml",
      "text/csv",
      "application/toml",
    ],
  },
};

// Browsers often report no type (or a generic one) for .md, .yaml, .toml and .ini files,
// so these are accepted and the extension decides the stored type.
const UNKNOWN_MIME_TYPES = new Set(["", "application/octet-stream"]);

export function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot > 0 ? fileName.slice(dot + 1).toLowerCase() : "";
}

// The `accept` attribute for a type's file input.
export function getUploadAccept(typeName: FileItemTypeName): string {
  const rule = UPLOAD_RULES[typeName];
  return [...Object.keys(rule.extensions).map((ext) => `.${ext}`), ...rule.mimeTypes].join(",");
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / MB).toFixed(1)} MB`;
}

export interface UploadCandidate {
  name: string;
  size: number;
  type: string;
}

export type UploadCheck =
  | { ok: true; extension: string; contentType: string }
  | { ok: false; error: string };

// Checks a file against its item type's size, extension and MIME rules.
export function checkUpload(typeName: FileItemTypeName, file: UploadCandidate): UploadCheck {
  const rule = UPLOAD_RULES[typeName];
  const label = typeName === "image" ? "Image" : "File";

  if (file.size <= 0) return { ok: false, error: `${label} is empty` };
  if (file.size > rule.maxBytes) {
    return { ok: false, error: `${label} must be ${formatFileSize(rule.maxBytes)} or smaller` };
  }

  const extension = getFileExtension(file.name);
  const contentType = rule.extensions[extension];
  const mimeType = file.type.toLowerCase();
  if (!contentType || (!UNKNOWN_MIME_TYPES.has(mimeType) && !rule.mimeTypes.includes(mimeType))) {
    const allowed = Object.keys(rule.extensions).map((ext) => `.${ext}`).join(", ");
    return { ok: false, error: `Unsupported file type. Allowed: ${allowed}` };
  }

  return { ok: true, extension, contentType };
}

// Keeps the name a user sees: drops any folder path and control characters, and caps the length.
export function sanitizeFileName(fileName: string): string {
  const base = fileName.split(/[/\\]/).pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!cleaned) return "file";
  if (cleaned.length <= 255) return cleaned;

  const extension = getFileExtension(cleaned);
  const suffix = extension ? `.${extension}` : "";
  return cleaned.slice(0, 255 - suffix.length) + suffix;
}

// R2 object key for a new upload. Files are grouped by user so they're easy to find and clean up.
export function buildFileKey(userId: string, extension: string, id: string): string {
  return `users/${userId}/${id}.${extension}`;
}

// SVG can contain scripts, so it's never shown inline from our origin, only downloaded.
const INLINE_CONTENT_TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

export function canServeInline(contentType: string): boolean {
  return INLINE_CONTENT_TYPES.has(contentType);
}

// The stored content type for a key, from its extension. Falls back to a generic binary type.
export function getContentTypeForKey(key: string): string {
  const extension = getFileExtension(key);
  for (const rule of Object.values(UPLOAD_RULES)) {
    if (rule.extensions[extension]) return rule.extensions[extension];
  }
  return "application/octet-stream";
}

// Content-Disposition with an ASCII fallback name plus the exact UTF-8 name (RFC 6266).
export function getContentDisposition(fileName: string, inline = false): string {
  const fallback = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(fileName).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `${inline ? "inline" : "attachment"}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}
