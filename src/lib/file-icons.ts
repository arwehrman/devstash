import {
  File,
  FileBraces,
  FileCode,
  FileCog,
  FileSpreadsheet,
  FileText,
  type LucideIcon,
} from "lucide-react";

import { getFileExtension } from "@/lib/uploads";

// Icons for the file extensions that can be uploaded (see UPLOAD_RULES in uploads.ts).
const FILE_EXTENSION_ICONS: Record<string, LucideIcon> = {
  pdf: FileText,
  txt: FileText,
  md: FileText,
  json: FileBraces,
  xml: FileCode,
  csv: FileSpreadsheet,
  yaml: FileCog,
  yml: FileCog,
  toml: FileCog,
  ini: FileCog,
};

// The icon for a file name, chosen by its extension. Unknown or missing names get a plain file.
export function getFileIcon(fileName: string | null | undefined): LucideIcon {
  if (!fileName) return File;
  return FILE_EXTENSION_ICONS[getFileExtension(fileName)] ?? File;
}
