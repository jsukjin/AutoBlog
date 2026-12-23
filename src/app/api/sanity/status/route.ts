import { NextResponse } from "next/server";
import { sanityConfigured, sanityQuery } from "@/lib/sanity";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!sanityConfigured) {
    return NextResponse.json({ connected: false, reason: "SANITY_PROJECT_ID is not configured" });
  }

  try {
    const counts = await sanityQuery<{ total: number; approved: number; needsReview: number }>(
      `{"total": count(*[_type == "post"]), "approved": count(*[_type == "post" && reviewStatus == "approved"]), "needsReview": count(*[_type == "post" && reviewStatus == "needs_review"])}`,
    );
    return NextResponse.json({ connected: true, counts });
  } catch (error) {
    return NextResponse.json(
      { connected: false, reason: error instanceof Error ? error.message : "Sanity connection failed" },
      { status: 502 },
    );
  }
}
