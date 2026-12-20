import {
  File,
  FileBraces,
  FileCode,
  FileCog,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { describe, expect, it } from "vitest";

import { getFileIcon } from "./file-icons";

describe("getFileIcon", () => {
  it.each([
    ["report.pdf", FileText],
    ["notes.md", FileText],
    ["readme.txt", FileText],
    ["package.json", FileBraces],
    ["feed.xml", FileCode],
    ["data.csv", FileSpreadsheet],
    ["config.yaml", FileCog],
    ["config.yml", FileCog],
    ["pyproject.toml", FileCog],
    ["settings.ini", FileCog],
  ])("picks the icon for %s", (fileName, icon) => {
    expect(getFileIcon(fileName)).toBe(icon);
  });

  it("ignores the extension's case", () => {
    expect(getFileIcon("REPORT.PDF")).toBe(FileText);
  });

  it("falls back to a plain file for unknown, missing or dot-only names", () => {
    expect(getFileIcon("archive.zip")).toBe(File);
    expect(getFileIcon("Makefile")).toBe(File);
    expect(getFileIcon(".env")).toBe(File);
    expect(getFileIcon(null)).toBe(File);
    expect(getFileIcon(undefined)).toBe(File);
  });
});
