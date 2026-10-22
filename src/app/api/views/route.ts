
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid view request." },
        { status: 400 }
      );
    }

    const input = body as Record<string, unknown>;
    const articleId =
      typeof input.article_id === "string" ? input.article_id.trim() : "";
    const visitorId =
      typeof input.visitor_id === "string" ? input.visitor_id.trim() : "";

    if (
      !articleId ||
      articleId.length > 100 ||
      !/^[0-9a-f-]{36}$/i.test(visitorId)
    ) {
      return NextResponse.json(
        { error: "Invalid article or visitor ID." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data: article, error: articleError } = await supabase
      .from("openpage_articles")
      .select("id, slug")
      .eq("id", articleId)
      .eq("status", "published")
      .maybeSingle();

    if (articleError || !article) {
      return NextResponse.json(
        { error: "Published article not found." },
        { status: 404 }
      );
    }

    const { error } = await supabase.from("openpage_page_views").insert({
      article_id: articleId,
      visitor_id: visitorId,
      page_path: `/articles/${article.slug}`,
    });

    if (error) {
      console.error("Could not record article view:", error.message);
      return NextResponse.json(
        { error: "Could not record view." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Invalid view request." },
      { status: 400 }
    );
  }
}
