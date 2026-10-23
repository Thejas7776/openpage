import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export default async function AdminDashboardPage() {
  const supabase = await createSupabaseServerClient();
  const isDevelopment = process.env.NODE_ENV === "development";

  if (!isDevelopment) {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      throw new Error(`Could not verify admin sign-in: ${authError.message}`);
    }

    if (!user) {
      redirect("/admin/login");
    }

    const { data: isAdmin, error: adminError } = await supabase.rpc(
      "is_openpage_admin"
    );

    if (adminError) {
      throw new Error(`Could not verify admin access: ${adminError.message}`);
    }

    if (isAdmin !== true) {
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
  }

  const [
    { count: articleCount, error: articlesError },
    { count: publishedCount, error: publishedError },
    { count: clickCount, error: clicksError },
    { count: feedbackCount, error: feedbackError },
    { count: pageViewCount, error: pageViewsError },
    { count: ratingCount, error: ratingsError },
    { count: reactionCount, error: reactionsError },
  ] = await Promise.all([
    supabase
      .from("openpage_articles")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("openpage_articles")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("openpage_click_events")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("openpage_feedback")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("openpage_page_views")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("openpage_ratings")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("openpage_reactions")
      .select("id", { count: "exact", head: true }),
  ]);

  const metrics = [
    { label: "Total articles", count: articleCount, error: articlesError },
    { label: "Published articles", count: publishedCount, error: publishedError },
    { label: "Click events", count: clickCount, error: clicksError },
    { label: "Feedback submissions", count: feedbackCount, error: feedbackError },
    { label: "Page views", count: pageViewCount, error: pageViewsError },
    { label: "Ratings", count: ratingCount, error: ratingsError },
    { label: "Reactions", count: reactionCount, error: reactionsError },
  ];

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
              OpenPage
            </p>
            <h1 className="mt-1 text-3xl font-bold">Admin dashboard</h1>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
          >
            View website
          </Link>
          <a
            href="/admin"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
          >
            Refresh
          </a>
        </header>

        {isDevelopment && (
          <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Local development only: admin sign-in is bypassed. Production
            requires an authorized admin account.
          </p>
        )}

        <section
          aria-label="Database statistics"
          className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {metrics.map(({ label, count, error }) => (
            <article
              key={label}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="text-sm font-medium text-slate-600">{label}</h2>
              {error ? (
                <p role="alert" className="mt-3 text-sm text-red-700">
                  Could not load: {error.message}
                </p>
              ) : (
                <p className="mt-3 text-3xl font-bold">
                  {(count ?? 0).toLocaleString()}
                </p>
              )}
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
