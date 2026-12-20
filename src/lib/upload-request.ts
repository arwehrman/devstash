import type { ActionResult } from "@/types/actions";

export type UploadRequestResult = ActionResult<{ id: string }>;

const GENERIC_ERROR = "Couldn't upload the file. Please try again.";
const TIMEOUT_ERROR = "The upload timed out. Check your connection and try again.";

// Long enough for a 10 MB file on a slow connection; stops the dialog waiting forever.
export const UPLOAD_TIMEOUT_MS = 2 * 60 * 1000;

// Browser-only: posts multipart form data with XMLHttpRequest, since fetch can't report
// upload progress. onProgress gets a 0–100 percentage. Gives up after UPLOAD_TIMEOUT_MS.
// Always resolves with { success, data, error }.
export function postUpload(
  url: string,
  formData: FormData,
  onProgress: (percent: number) => void
): Promise<UploadRequestResult> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.responseType = "json";
    xhr.timeout = UPLOAD_TIMEOUT_MS;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => resolve(toUploadResult(xhr.status, xhr.response));
    xhr.onerror = () => resolve({ success: false, data: null, error: GENERIC_ERROR });
    xhr.ontimeout = () => resolve({ success: false, data: null, error: TIMEOUT_ERROR });

    xhr.send(formData);
  });
}

// Turns the upload route's response into a result. Hosts can reject a large body before
// the route runs, so a 413 without our JSON still gets a clear message.
export function toUploadResult(status: number, body: unknown): UploadRequestResult {
  if (isUploadResult(body)) {
    if (body.success && status >= 200 && status < 300) return body;
    if (!body.success && body.error) return { success: false, data: null, error: body.error };
  }
  if (status === 413) return { success: false, data: null, error: "File is too large" };
  return { success: false, data: null, error: GENERIC_ERROR };
}

function isUploadResult(body: unknown): body is UploadRequestResult {
  return typeof body === "object" && body !== null && "success" in body;
}
