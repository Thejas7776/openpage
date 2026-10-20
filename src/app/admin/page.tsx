
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import ArticleActions from "./ArticleActions";

export default async function AdminDashboardPage() {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/admin/login");
  }

  const { data: isAdmin, error: adminError } = await supabase.rpc(
    "is_openpage_admin"
  );

  if (adminError || isAdmin !== true) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <h1 className="text-2xl font-bold">Access denied</h1>
          <p className="mt-3 leading-7 text-slate-600">
            This account is not authorized to manage OpenPage.
          </p>
          <form action="/auth/signout" method="post" className="mt-6">
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-slate-700"
            >
              Sign out
            </button>
          </form>
        </div>
      </main>
    );
  }

  const [
    { count: articleCount, error: articlesError },
    { count: publishedCount, error: publishedError },
    { count: feedbackCount, error: feedbackError },
    { count: viewCount, error: viewsError },
    { data: articles, error: articleListError },
  ] = await Promise.all([
    supabase
      .from("openpage_articles")
      .select("*", { count: "exact", head: true }),
    supabase
      .from("openpage_articles")
      .select("*", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("openpage_feedback")
      .select("*", { count: "exact", head: true }),
    supabase
      .from("openpage_views")
      .select("*", { count: "exact", head: true }),
    supabase
      .from("openpage_articles")
      .select("id, title, slug, category, status, created_at, published_at")
      .order("created_at", { ascending: false }),
  ]);

  const stats = [
    { label: "Total articles", value: articleCount, error: articlesError },
    {
      label: "Published articles",
      value: publishedCount,
      error: publishedError,
    },
    { label: "Reader feedback", value: feedbackCount, error: feedbackError },
    { label: "Article views", value: viewCount, error: viewsError },
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <Link href="/" className="text-2xl font-bold tracking-tight">
            Open<span className="text-blue-600">Page</span>
            <span className="ml-2 text-sm font-medium text-slate-500">
              Admin
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100"
            >
              View website
            </Link>

            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-bold">Welcome to OpenPage</h1>
        <p className="mt-3 text-slate-600">Signed in as {user.email}</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <p className="text-sm text-slate-500">{item.label}</p>
              <p className="mt-3 text-3xl font-bold">
                {item.error ? "—" : (item.value ?? 0)}
              </p>
              {item.error && (
                <p className="mt-2 text-xs text-red-600">
                  Could not load this statistic.
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold">Article management</h2>
            <p className="mt-2 text-slate-600">
              Create, edit, publish, unpublish, and manage articles.
            </p>
          </div>
          <Link
            href="/admin/articles/new"
            className="rounded-lg bg-blue-600 px-5 py-3 text-center font-semibold text-white hover:bg-blue-700"
          >
            + Create article
          </Link>
        </div>

        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 p-6">
            <h2 className="text-xl font-bold">All articles</h2>
            <p className="mt-1 text-sm text-slate-500">
              Your drafts and published articles appear here.
            </p>
          </div>

          {articleListError ? (
            <p className="p-6 text-red-600">
              Could not load articles. Please refresh the page.
            </p>
          ) : !articles || articles.length === 0 ? (
            <p className="p-6 text-slate-500">
              No articles yet. Create your first article above.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {articles.map((article) => (
                <div
                  key={article.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold">
                      {article.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {article.category} ·{" "}
                      {new Date(article.created_at).toLocaleDateString()}
                    </p>
                    <span
                      className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                        article.status === "published"
                          ? "bg-green-100 text-green-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {article.status === "published" ? "Published" : "Draft"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/articles/${article.id}/edit`}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-100"
                    >
                      Edit
                    </Link>

                    {article.status === "published" && (
                      <Link
                        href={`/articles/${article.slug}`}
                        className="font-semibold text-blue-600 hover:text-blue-800"
                      >
                        View
                      </Link>
                    )}

                    <ArticleActions
                      articleId={article.id}
                      status={article.status}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold">Preview website</h2>
          <p className="mt-2 text-slate-600">
            See how your published articles appear to readers.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block font-semibold text-blue-600 hover:text-blue-800"
          >
            View public homepage →
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-6 text-center text-sm text-slate-500">
          OpenPage Administration
        </div>
      </footer>
    </main>
  );
}
