
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import FeedbackForm from "./FeedbackForm";
import ViewTracker from "./ViewTracker";

type Article = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  content: string;
  category: string;
  author_name: string | null;
  cover_image_url: string | null;
  published_at: string | null;
  created_at: string;
};

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();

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

  if (!data) {
    notFound();
  }

  const article = data as Article;
  const date = article.published_at ?? article.created_at;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <ViewTracker articleId={article.id} />

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5">
          <Link href="/" className="text-2xl font-bold tracking-tight">
            Open<span className="text-blue-600">Page</span>
          </Link>

          <Link
            href="/"
            className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100"
          >
            ← All articles
          </Link>
        </div>
      </header>

      <article className="mx-auto max-w-4xl px-5 py-12 sm:py-16">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
          {article.category}
        </p>

        <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          {article.title}
        </h1>

        {article.description && (
          <p className="mt-6 text-lg leading-8 text-slate-600">
            {article.description}
          </p>
        )}

        <p className="mt-5 text-sm text-slate-500">
          Published{" "}
          {new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
        {article.author_name && (
          <p className="mt-2 text-sm text-slate-600">
            By <span className="font-medium">{article.author_name}</span>
          </p>
        )}

        {article.cover_image_url && (
          <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.cover_image_url}
              alt={article.title}
              className="max-h-[480px] w-full object-cover"
            />
          </div>
        )}

        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
          <div className="whitespace-pre-wrap break-words text-base leading-8 text-slate-700">
            {article.content}
          </div>
        </div>

        <FeedbackForm articleId={article.id} />

        <div className="mt-8">
          <Link
            href="/"
            className="font-semibold text-blue-600 hover:text-blue-800"
          >
            ← Back to OpenPage
          </Link>
        </div>
      </article>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-5 py-6 text-center text-sm text-slate-500">
          © 2026 OpenPage. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
