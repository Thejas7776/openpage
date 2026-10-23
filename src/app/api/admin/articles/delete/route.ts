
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

  if (!articleId) {
    return NextResponse.json(
      { error: "Article ID is required." },
      { status: 400 }
    );
  }

  const { data: existing, error: findError } = await supabase
    .from("openpage_articles")
    .select("id")
    .eq("id", articleId)
    .maybeSingle();

  if (findError || !existing) {
    return NextResponse.json(
      { error: "Article not found." },
      { status: 404 }
    );
  }

  const { error: deleteError } = await supabase
    .from("openpage_articles")
    .delete()
    .eq("id", articleId);

  if (deleteError) {
    console.error("Article deletion failed:", deleteError.message);

    return NextResponse.json(
      {
        error:
          "Could not delete the article. Check whether related feedback or views prevent deletion.",
      },
      { status: 500 }
    );
  }

  revalidateTag(publishedArticlesCacheTag, { expire: 0 });
  return NextResponse.redirect(new URL("/admin", request.url), 303);
}
