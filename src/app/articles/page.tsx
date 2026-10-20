
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase-server";

type Article = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  category: string;
  cover_image_url: string | null;
  published_at: string | null;
  created_at: string;
};

export default async function ArticlesPage() {
  const supabase = await createSupabaseServerClient();

  const { data: articles, error } = await supabase
    .from("openpage_articles")
    .select(
      "id, title, slug, description, category, cover_image_url, published_at, created_at"
    )
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Could not load OpenPage articles:", error.message);

    return (
      <main className="min-h-screen bg-slate-50 p-8 text-slate-900">
        <h1 className="text-2xl font-bold">
          Unable to load articles
        </h1>
        <p className="mt-2">Please try again later.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Link href="/" className="text-2xl font-bold">
            Open<span className="text-blue-600">Page</span>
          </Link>

          <Link
            href="/"
            className="rounded-full border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100"
          >
            ← Home
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <h1 className="text-4xl font-extrabold tracking-tight">
          All Articles
        </h1>

        <p className="mt-3 text-slate-600">
          Explore the latest stories and ideas on OpenPage.
        </p>

        {!articles || articles.length === 0 ? (
          <p className="mt-10 rounded-xl border border-slate-200 bg-white p-8 text-slate-600">
            No published articles yet. Check back soon!
          </p>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article: Article) => (
              <Link
                key={article.id}
                href={`/articles/${article.slug}`}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-lg"
              >
                {article.cover_image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={article.cover_image_url}
                    alt={article.title}
                    className="h-52 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-52 items-center justify-center bg-slate-200 text-slate-500">
                    OpenPage Article
                  </div>
                )}

                <div className="p-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                    {article.category}
                  </p>

                  <h2 className="mt-3 text-xl font-bold group-hover:text-blue-600">
                    {article.title}
                  </h2>

                  {article.description && (
                    <p className="mt-3 line-clamp-3 leading-6 text-slate-600">
                      {article.description}
                    </p>
                  )}

                  <p className="mt-5 text-sm text-slate-500">
                    {new Date(
                      article.published_at ?? article.created_at
                    ).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>

                  <span className="mt-4 inline-block font-semibold text-blue-600">
                    Read article →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
