
import Link from "next/link";
import {
  getPublishedArticles,
  type PublishedArticleSummary,
} from "@/lib/public-articles";
import CoverImage from "../CoverImage";

export default async function ArticlesPage() {
  let articles: PublishedArticleSummary[];
  try {
    articles = await getPublishedArticles();
  } catch {
    console.error("Could not load OpenPage articles.");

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
            {articles.map((article) => (
              <Link
                key={article.id}
                href={`/articles/${article.slug}`}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-lg"
              >
                {article.cover_image_url ? (
                  <CoverImage
                    src={article.cover_image_url}
                    alt={article.title}
                    className="h-52 w-full object-cover"
                    fallbackClassName="flex items-center justify-center bg-slate-100 text-sm text-slate-600"
                    loading={article === articles[0] ? "eager" : "lazy"}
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
