import { NextResponse, type NextRequest } from "next/server";

import { getItemDetail } from "@/lib/db/items";
import { getSessionUserId } from "@/lib/session";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ success: false, data: null, error }, { status });
}

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/items/[id]">) {
  const userId = await getSessionUserId();
  if (!userId) return errorResponse("Unauthorized", 401);

  const { id } = await ctx.params;

  try {
    // Scoped to the signed-in user, so other users' items return 404.
    const item = await getItemDetail(userId, id);
    if (!item) return errorResponse("Item not found", 404);

    return NextResponse.json({ success: true, data: item, error: null });
  } catch (error) {
    console.error("Failed to load item:", error);
    return errorResponse("Failed to load item", 500);
  }
}
