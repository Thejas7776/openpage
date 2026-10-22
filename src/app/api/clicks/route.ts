import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid click event." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid click event." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const articleId =
    typeof input.article_id === "string" ? input.article_id.trim() : "";
  const visitorId =
    typeof input.visitor_id === "string" ? input.visitor_id.trim() : "";
  const eventName =
    typeof input.event_name === "string" ? input.event_name.trim() : "";
  const target = typeof input.target === "string" ? input.target.trim() : "";

  if (
    !articleId ||
    articleId.length > 100 ||
    !/^[0-9a-f-]{36}$/i.test(visitorId) ||
    eventName !== "article_open" ||
    target !== "article"
  ) {
    return NextResponse.json({ error: "Invalid click event." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: article, error: articleError } = await supabase
    .from("openpage_articles")
    .select("id, slug")
    .eq("id", articleId)
    .eq("status", "published")
    .maybeSingle();

  if (articleError) {
    console.error("Could not verify article click:", articleError.message);
    return NextResponse.json(
      { error: "Could not verify article." },
      { status: 500 }
    );
  }

  if (!article) {
    return NextResponse.json(
      { error: "Published article not found." },
      { status: 404 }
    );
  }

  const { error: insertError } = await supabase
    .from("openpage_click_events")
    .insert({
      article_id: articleId,
      visitor_id: visitorId,
      event_name: eventName,
      target,
      page_path: `/articles/${article.slug}`,
    });

  if (insertError) {
    console.error("Could not record article click:", insertError.message);
    return NextResponse.json(
      { error: "Could not record click." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
