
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
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }

  const formData = await request.formData();

  const id = String(formData.get("article_id") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const imageUrl = String(formData.get("cover_image_url") ?? "").trim();
  const status = String(formData.get("status") ?? "");

  if (!id || !title || !category || !content) {
    return NextResponse.json(
      { error: "Please fill in all required fields." },
      { status: 400 }
    );
  }

  if (!["draft", "published"].includes(status)) {
    return NextResponse.json(
      { error: "Invalid article status." },
      { status: 400 }
    );
  }

  let coverImageUrl: string | null = null;

  if (imageUrl) {
    try {
      const parsed = new URL(imageUrl);
      if (parsed.protocol !== "https:") {
        throw new Error("HTTPS required");
      }
      coverImageUrl = parsed.toString();
    } catch {
      return NextResponse.json(
        { error: "Enter a valid HTTPS cover image URL." },
        { status: 400 }
      );
    }
  }

  const { data: existing, error: findError } = await supabase
    .from("openpage_articles")
    .select("id, published_at")
    .eq("id", id)
    .maybeSingle();

  if (findError || !existing) {
    return NextResponse.json(
      { error: "Article not found." },
      { status: 404 }
    );
  }

  const publishedAt =
    status === "draft"
      ? null
      : existing.published_at ?? new Date().toISOString();

  const { error: updateError } = await supabase
    .from("openpage_articles")
    .update({
      title,
      description,
      category,
      content,
      cover_image_url: coverImageUrl,
      status,
      published_at: publishedAt,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (updateError) {
    console.error("Article update failed:", updateError.message);
    return NextResponse.json(
      { error: "Could not update the article." },
      { status: 500 }
    );
  }

  revalidateTag(publishedArticlesCacheTag, { expire: 0 });
  return NextResponse.redirect(new URL("/admin", request.url), 303);
}
