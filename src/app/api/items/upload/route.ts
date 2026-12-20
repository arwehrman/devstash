import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/auth";
import { uploadFileItem } from "@/lib/item-uploads";
import { UPLOAD_RULES } from "@/lib/uploads";

// The largest allowed file plus room for the other form fields.
const MAX_REQUEST_BYTES = Math.max(...Object.values(UPLOAD_RULES).map((rule) => rule.maxBytes)) + 64 * 1024;

function errorResponse(error: string, status: number) {
  return NextResponse.json({ success: false, data: null, error }, { status });
}

// Creates a file or image item: multipart form data with typeName, title, description,
// tags (repeated) and file.
export async function POST(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return errorResponse("Your session has ended. Please sign in again.", 401);

  // Reject oversized uploads before reading the body. formData() buffers the whole body,
  // so a request without a size (e.g. chunked) is refused rather than read unchecked.
  // Browsers always send Content-Length with FormData.
  const contentLength = Number(request.headers.get("content-length") ?? NaN);
  if (!Number.isInteger(contentLength) || contentLength <= 0) {
    return errorResponse("Upload size is missing", 411);
  }
  if (contentLength > MAX_REQUEST_BYTES) return errorResponse("File is too large", 413);

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse("Invalid upload", 400);
  }

  const { status, ...body } = await uploadFileItem(userId, formData);
  return NextResponse.json(body, { status });
}
