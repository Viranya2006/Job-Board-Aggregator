import { NextResponse } from "next/server";
import { deleteSource, getSourceById } from "@/lib/db/queries";

export async function DELETE(
  _req: Request,
  props: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const rawParams = await Promise.resolve(props?.params);
    const id = parseInt(rawParams?.id, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: "Invalid source ID" }, { status: 400 });
    }

    const source = getSourceById(id);
    if (!source) {
      return NextResponse.json({ error: "Source not found" }, { status: 404 });
    }

    const success = deleteSource(id);
    return NextResponse.json({ success, deletedId: id });
  } catch (error: unknown) {
    console.error("DELETE source error:", error);
    const message = error instanceof Error ? error.message : "Failed to delete source";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
