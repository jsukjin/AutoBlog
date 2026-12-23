import { NextRequest, NextResponse } from "next/server";
import { assertAutomationRequest } from "@/lib/automation-auth";
import { listKeywords } from "@/lib/airtable";

export async function GET(request: NextRequest) {
  try {
    assertAutomationRequest(request);
    const status = request.nextUrl.searchParams.get("status") || undefined;
    return NextResponse.json({ records: await listKeywords(status) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: message === "Unauthorized" ? 401 : 500 });
  }
}
