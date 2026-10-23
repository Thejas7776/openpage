
import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { publishedArticlesCacheTag } from "@/lib/public-articles";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.redirect(
      new URL("/admin/login", request.url),
      303
    );
  }

  const { data: isAdmin, error: adminError } = await supabase.rpc(
    "is_openpage_admin"
  );

  if (adminError || isAdmin !== true) {
    return NextResponse.json(
      { error: "Access denied." },
      { status: 403 }
    );
  }

  const formData = await request.formData();
  const articleId = String(formData.get("article_id") ?? "").trim();
  const status = String(formData.get("status") ?? "");

  if (!articleId || !["draft", "published"].includes(status)) {
    return NextResponse.json(
      { error: "Invalid article or status." },
      { status: 400 }
    );
  }

  const { data: existing, error: findError } = await supabase
    .from("openpage_articles")
    .select("id, status")
    .eq("id", articleId)
    .maybeSingle();

  if (findError || !existing) {
    return NextResponse.json(
      { error: "Article not found." },
      { status: 404 }
    );
  }

  const { error: updateError } = await supabase
    .from("openpage_articles")
    .update({
      status,
      published_at:
        status === "published"
          ? new Date().toISOString()
          : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", articleId);

  if (updateError) {
    console.error("Article status update failed:", updateError.message);
    return NextResponse.json(
      { error: "Could not update article status." },
      { status: 500 }
    );
  }

  revalidateTag(publishedArticlesCacheTag, { expire: 0 });
  return NextResponse.redirect(new URL("/admin", request.url), 303);
}
