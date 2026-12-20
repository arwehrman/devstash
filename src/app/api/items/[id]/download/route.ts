import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/auth";
import { getItemFile } from "@/lib/db/items";
import { getR2Object } from "@/lib/r2";
import { canServeInline, getContentDisposition, getContentTypeForKey } from "@/lib/uploads";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ success: false, data: null, error }, { status });
}

// Streams the signed-in user's file from R2, so the bucket stays private and there's no
// CORS setup. Downloads by default; `?inline=1` shows PNG, JPEG, GIF and WebP images
// in the page (for previews). SVG and other files are always downloaded.
export async function GET(request: NextRequest, ctx: RouteContext<"/api/items/[id]/download">) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return errorResponse("Unauthorized", 401);

  const { id } = await ctx.params;

  try {
    // Scoped to the signed-in user, so other users' files return 404.
    const file = await getItemFile(userId, id);
    if (!file) return errorResponse("File not found", 404);

    const object = await getR2Object(file.key);
    if (!object) return errorResponse("File not found", 404);

    const contentType = getContentTypeForKey(file.key);
    const inline = request.nextUrl.searchParams.get("inline") === "1" && canServeInline(contentType);

    const headers = new Headers({
      "Content-Type": contentType,
      "Content-Disposition": getContentDisposition(file.name, inline),
      "X-Content-Type-Options": "nosniff",
      // If a file is ever opened directly, it can't run scripts or load anything.
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      "Cache-Control": "private, no-store",
    });
    if (object.size !== undefined) headers.set("Content-Length", String(object.size));

    return new Response(object.body, { headers });
  } catch (error) {
    console.error("File download failed:", error);
    return errorResponse("Failed to load file", 500);
  }
}
