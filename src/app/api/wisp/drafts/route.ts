import { NextRequest, NextResponse } from "next/server";
import { assertAutomationRequest } from "@/lib/automation-auth";
import { listKeywords } from "@/lib/airtable";
import { config } from "@/config";

type DraftInput = { keywordId: string; title: string; slug: string; content: string; description?: string; image?: string; metadata?: Record<string, unknown> };

export async function POST(request: NextRequest) {
  try {
    assertAutomationRequest(request);
    if (!process.env.WISP_API_KEY) throw new Error("WISP_API_KEY is not configured");
    if (!config.blogId) throw new Error("NEXT_PUBLIC_BLOG_ID is not configured");
    const input = (await request.json()) as DraftInput;
    const reviewRecords = await listKeywords("review");
    if (!reviewRecords.some((record) => record.id === input.keywordId)) {
      return NextResponse.json({ error: "Only an Airtable record with status=review can create a Wisp draft" }, { status: 409 });
    }
    if (!input.title || !input.slug || !input.content) return NextResponse.json({ error: "title, slug and content are required" }, { status: 400 });
    const response = await fetch("https://www.wisp.blog/api/rest/v1/posts", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WISP_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ title: input.title, slug: input.slug, content: input.content, description: input.description, image: input.image, metadata: JSON.stringify({ ...input.metadata, keywordId: input.keywordId, source: "AutoBlog" }), publishedAt: null }),
    });
    const body = await response.json();
    return NextResponse.json(body, { status: response.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: message === "Unauthorized" ? 401 : 500 });
  }
}
