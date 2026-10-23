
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
      { error: "You are not authorized to create articles." },
      { status: 403 }
    );
  }

  const formData = await request.formData();

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const coverImage = String(formData.get("cover_image_url") ?? "").trim();
  const status = String(formData.get("status") ?? "draft");

  if (!title || !description || !category || !content) {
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

  if (coverImage) {
    try {
      const parsedUrl = new URL(coverImage);

      if (parsedUrl.protocol !== "https:") {
        throw new Error("HTTPS required");
      }

      coverImageUrl = parsedUrl.toString();
    } catch {
      return NextResponse.json(
        { error: "Enter a valid HTTPS cover image URL." },
        { status: 400 }
      );
    }
  }

  const slug =
    title
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 150) +
    "-" +
    crypto.randomUUID().slice(0, 8);

  const { data: article, error: insertError } = await supabase
    .from("openpage_articles")
    .insert({
      title,
      slug,
      description,
      category,
      content,
      cover_image_url: coverImageUrl,
      status,
      author_id: user.id,
      published_at: status === "published" ? new Date().toISOString() : null,
    })
    .select("slug, status")
    .single();

  if (insertError) {
    console.error("OpenPage article creation failed:", insertError.message);

    return NextResponse.json(
      { error: "Could not save the article. Check the terminal for details." },
      { status: 500 }
    );
  }

  const destination =
    article.status === "published"
      ? `/articles/${article.slug}`
      : "/admin";

  revalidateTag(publishedArticlesCacheTag, { expire: 0 });
  return NextResponse.redirect(new URL(destination, request.url), 303);
}
