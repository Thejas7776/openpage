import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";

export const publishedArticlesCacheTag = "openpage-published-articles";

export type PublishedArticleSummary = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  category: string;
  cover_image_url: string | null;
  published_at: string | null;
  created_at: string;
};

export type PublishedArticle = PublishedArticleSummary & {
  content: string;
  author_name: string | null;
};

const getCachedPublishedArticles = unstable_cache(
  async (): Promise<PublishedArticleSummary[]> => {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data, error } = await supabase
      .from("openpage_articles")
      .select(
        "id, title, slug, description, category, cover_image_url, published_at, created_at"
      )
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Could not load OpenPage articles:", error.message);
      throw new Error("Unable to load OpenPage articles.");
    }

    return data ?? [];
  },
  ["openpage-published-articles"],
  { revalidate: 300, tags: [publishedArticlesCacheTag] }
);

const getCachedPublishedArticle = unstable_cache(
  async (slug: string): Promise<PublishedArticle | null> => {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data, error } = await supabase
      .from("openpage_articles")
      .select(
        "id, title, slug, description, content, category, author_name, cover_image_url, published_at, created_at"
      )
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error) {
      console.error("Could not load OpenPage article:", error.message);
      throw new Error("Unable to load this article.");
    }

    return data;
  },
  ["openpage-published-article"],
  { revalidate: 300, tags: [publishedArticlesCacheTag] }
);

export function getPublishedArticles() {
  return getCachedPublishedArticles();
}

export function getPublishedArticle(slug: string) {
  return getCachedPublishedArticle(slug);
}
