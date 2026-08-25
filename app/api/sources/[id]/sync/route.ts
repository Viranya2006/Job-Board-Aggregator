import { NextResponse } from "next/server";
import { syncSource } from "@/lib/ingestion/sync-runner";
import { getSourceById } from "@/lib/db/queries";

export async function POST(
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

    const result = await syncSource(id);
    return NextResponse.json({ result });
  } catch (error: unknown) {
    console.error("POST sync source error:", error);
    const message = error instanceof Error ? error.message : "Sync failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
