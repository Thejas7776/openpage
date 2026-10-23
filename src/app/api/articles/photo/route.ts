import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { publishedArticlesCacheTag } from "@/lib/public-articles";
import { verifyArticlePhotoEditToken } from "@/lib/article-photo-edit-token";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid photo edit request." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid photo edit request." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const tokenPayload = verifyArticlePhotoEditToken(input.token);
  if (!tokenPayload) {
    return NextResponse.json(
      { error: "This photo edit link is invalid." },
      { status: 403 }
    );
  }

  let supabase;
  try {
    supabase = createSupabaseAdminClient();
  } catch (error) {
    console.error(
      "Article photo editor is not configured:",
      error instanceof Error ? error.message : "Unknown configuration error"
    );
    return NextResponse.json(
      { error: "Photo editing is not configured on the server." },
      { status: 500 }
    );
  }

  const { data: article, error: articleError } = await supabase
    .from("openpage_articles")
    .select(
      "id, title, description, category, content, slug, cover_image_url"
    )
    .eq("slug", tokenPayload.slug)
    .eq("status", "published")
    .maybeSingle();

  if (articleError) {
    console.error("Could not load article for photo edit:", articleError.message);
    return NextResponse.json(
      { error: "Could not load this article. Please try again." },
      { status: 500 }
    );
  }

  if (!article) {
    return NextResponse.json(
      { error: "This published article could not be found." },
      { status: 404 }
    );
  }

  if (input.action === "load") {
    return NextResponse.json({
      article: {
        title: article.title,
        description: article.description,
        category: article.category,
        content: article.content,
        cover_image_url: article.cover_image_url,
      },
    });
  }

  const title = typeof input.title === "string" ? input.title.trim() : "";
  const description =
    typeof input.description === "string" ? input.description.trim() : "";
  const category =
    typeof input.category === "string" ? input.category.trim() : "";
  const content = typeof input.content === "string" ? input.content.trim() : "";

  if (
    input.action !== "update" ||
    typeof input.cover_image_url !== "string" ||
    title.length < 1 ||
    title.length > 200 ||
    description.length > 500 ||
    category.length < 1 ||
    category.length > 100 ||
    content.length < 1 ||
    content.length > 20_000
  ) {
    return NextResponse.json(
      { error: "Check the article fields and their maximum lengths." },
      { status: 400 }
    );
  }

  const coverImage = input.cover_image_url.trim();
  let coverImageUrl: string | null = null;

  if (coverImage) {
    try {
      if (coverImage.length > 2048) {
        throw new Error("Image URL is too long");
      }
      const parsedUrl = new URL(coverImage);
      if (parsedUrl.protocol !== "https:") {
        throw new Error("HTTPS required");
      }
      coverImageUrl = parsedUrl.toString();
    } catch {
      return NextResponse.json(
        { error: "Enter a valid HTTPS image URL or remove the photo." },
        { status: 400 }
      );
    }
  }

  const { error: updateError } = await supabase
    .from("openpage_articles")
    .update({
      title,
      description: description || null,
      category,
      content,
      cover_image_url: coverImageUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", article.id)
    .eq("status", "published");

  if (updateError) {
    console.error("Could not update article from publisher link:", updateError.message);
    return NextResponse.json(
      { error: "Could not update the article. Please try again." },
      { status: 500 }
    );
  }

  revalidateTag(publishedArticlesCacheTag, { expire: 0 });

  return NextResponse.json({ success: true });
}
