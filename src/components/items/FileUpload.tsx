"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FileIcon, Upload, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  checkUpload,
  formatFileSize,
  getUploadAccept,
  UPLOAD_RULES,
  type FileItemTypeName,
} from "@/lib/uploads";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  typeName: FileItemTypeName;
  file: File | null;
  onFileChange: (file: File | null) => void;
  // Upload percentage while the form is submitting; null otherwise.
  progress: number | null;
  disabled?: boolean;
}

// Drag-and-drop or click-to-choose file picker. Checks the file against the type's rules
// before accepting it, then shows a preview (images) or the name and size (files).
export function FileUpload({ typeName, file, onFileChange, progress, disabled }: FileUploadProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const rule = UPLOAD_RULES[typeName];
  const extensions = Object.keys(rule.extensions).map((ext) => `.${ext}`).join(", ");

  // Object URLs are made when a file is chosen and revoked when it's replaced or removed.
  function setPreview(url: string | null) {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = url;
    setPreviewUrl(url);
  }

  useEffect(() => () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  function removeFile() {
    setPreview(null);
    onFileChange(null);
  }

  function selectFile(selected: File | undefined) {
    if (!selected) return;
    const check = checkUpload(typeName, selected);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setPreview(typeName === "image" ? URL.createObjectURL(selected) : null);
    onFileChange(selected);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (!disabled) selectFile(event.dataTransfer.files[0]);
  }

  return (
    <div className="flex flex-col gap-2">
      {file ? (
        <SelectedFile
          file={file}
          previewUrl={previewUrl}
          progress={progress}
          disabled={disabled}
          onRemove={removeFile}
        />
      ) : (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "flex flex-col items-center gap-2 rounded-lg border border-dashed p-6 text-center transition-colors",
            dragging && "border-primary bg-muted/50",
            disabled && "opacity-50"
          )}
        >
          <Upload className="size-6 text-muted-foreground" aria-hidden />
          <p className="text-sm">
            Drag and drop {typeName === "image" ? "an image" : "a file"}, or{" "}
            <Button
              type="button"
              variant="link"
              className="h-auto p-0"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              aria-describedby={`${id}-rules`}
            >
              browse
            </Button>
          </p>
          <p id={`${id}-rules`} className="text-xs text-muted-foreground">
            {extensions} · up to {formatFileSize(rule.maxBytes)}
          </p>
          <input
            ref={inputRef}
            type="file"
            accept={getUploadAccept(typeName)}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            disabled={disabled}
            onChange={(event) => {
              selectFile(event.target.files?.[0]);
              // Allow choosing the same file again after removing it.
              event.target.value = "";
            }}
          />
        </div>
      )}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface SelectedFileProps {
  file: File;
  previewUrl: string | null;
  progress: number | null;
  disabled?: boolean;
  onRemove: () => void;
}

function SelectedFile({ file, previewUrl, progress, disabled, onRemove }: SelectedFileProps) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex items-center gap-3">
        {previewUrl ? (
          // A local blob preview: next/image can't optimize it.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl} alt="" className="size-14 shrink-0 rounded-md bg-muted object-cover" />
        ) : (
          <div className="flex size-14 shrink-0 items-center justify-center rounded-md bg-muted">
            <FileIcon className="size-6 text-muted-foreground" aria-hidden />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{file.name}</p>
          <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Remove ${file.name}`}
        >
          <X />
        </Button>
      </div>
      {progress !== null && (
        <div className="flex items-center gap-3">
          <div
            role="progressbar"
            aria-label="Upload progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full bg-primary transition-[width]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
            {progress}%
          </span>
        </div>
      )}
    </div>
  );
}
