import { NextResponse } from "next/server";
import { updateJobUserStatus } from "@/lib/db/queries";

export async function PATCH(
  req: Request,
  props: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const rawParams = await Promise.resolve(props?.params);
    const id = parseInt(rawParams?.id, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: "Invalid job ID" }, { status: 400 });
    }

    const body = await req.json();
    const { user_status } = body;

    if (!["default", "saved", "applied", "hidden"].includes(user_status)) {
      return NextResponse.json(
        { error: "Invalid user_status. Must be 'default', 'saved', 'applied', or 'hidden'" },
        { status: 400 }
      );
    }

    const success = updateJobUserStatus(id, user_status);
    return NextResponse.json({ success, id, user_status });
  } catch (error: unknown) {
    console.error("PATCH job status error:", error);
    const message = error instanceof Error ? error.message : "Failed to update job status";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
