import { NextResponse } from "next/server";
import { getStats } from "@/lib/db/queries";

export async function GET() {
  try {
    const stats = getStats();
    return NextResponse.json({ stats });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch stats";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
