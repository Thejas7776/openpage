
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { trackArticleClick } from "@/lib/openpage-analytics";

export type ArticleItem = {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  cover_image_url: string | null;
  date: string;
};

type ArticleListProps = {
  articles: ArticleItem[];
};

export default function ArticleList({ articles }: ArticleListProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const categories = useMemo(
    () => ["All", ...new Set(articles.map((article) => article.category))],
    [articles]
  );

  const filteredArticles = useMemo(() => {
    const query = search.trim().toLowerCase();

    return articles.filter((article) => {
      const matchesSearch =
        article.title.toLowerCase().includes(query) ||
        article.description.toLowerCase().includes(query) ||
        article.category.toLowerCase().includes(query);

      const matchesCategory =
        category === "All" || article.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [articles, search, category]);

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <section id="articles" className="mx-auto max-w-6xl px-6 pb-20">
      <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold text-orange-700">
            THE OPENPAGE JOURNAL
          </p>
          <h2 className="mt-2 text-3xl font-bold">Latest articles</h2>
        </div>

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search articles..."
          aria-label="Search articles"
          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-orange-600 md:max-w-xs"
        />
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        {categories.map((item) => (
          <button
            key={item}
            onClick={() => setCategory(item)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
              category === item
                ? "border-[#202020] bg-[#202020] text-white"
                : "border-gray-300 bg-white hover:border-orange-600"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredArticles.map((article) => (
          <article
            key={article.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-white transition hover:-translate-y-1 hover:shadow-lg"
          >
            <Link
              href={`/articles/${article.slug}`}
              onClick={() => trackArticleClick(article.id)}
              className="flex h-48 items-center justify-center overflow-hidden bg-gradient-to-br from-orange-100 via-amber-50 to-rose-100"
              aria-label={`Read ${article.title}`}
            >
              {article.cover_image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={article.cover_image_url}
                  alt={article.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="px-4 text-center text-4xl font-black tracking-tight text-orange-800/80">
                  OpenPage.
                </span>
              )}
            </Link>

            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-orange-700">
                <span>{article.category}</span>
                <time
                  dateTime={article.date}
                  className="text-gray-500"
                >
                  {formatDate(article.date)}
                </time>
              </div>

              <h3 className="mt-4 text-xl font-bold leading-snug">
                {article.title}
              </h3>

              <p className="mt-3 flex-1 text-sm leading-6 text-gray-600">
                {article.description}
              </p>

              <Link
                href={`/articles/${article.slug}`}
                onClick={() => trackArticleClick(article.id)}
                className="mt-6 font-semibold hover:text-orange-700"
              >
                Read article →
              </Link>
            </div>
          </article>
        ))}
      </div>

      {filteredArticles.length === 0 && (
        <p className="py-12 text-center text-gray-500">
          {articles.length === 0
            ? "No published articles yet. Check back soon!"
            : "No articles match your search."}
        </p>
      )}
    </section>
  );
}
