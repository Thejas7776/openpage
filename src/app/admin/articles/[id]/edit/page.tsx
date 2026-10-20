
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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
    redirect("/admin");
  }

  const { data: article, error } = await supabase
    .from("openpage_articles")
    .select(
      "id, title, description, category, cover_image_url, content, status"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error("Could not load this article.");
  }

  if (!article) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/admin"
          className="font-semibold text-blue-600 hover:text-blue-800"
        >
          ← Back to dashboard
        </Link>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h1 className="text-3xl font-bold">Edit article</h1>
          <p className="mt-2 text-slate-600">
            Update your article and save your changes.
          </p>

          <form
            action="/api/admin/articles/update"
            method="post"
            className="mt-8 space-y-5"
          >
            <input type="hidden" name="article_id" value={article.id} />

            <div>
              <label htmlFor="title" className="mb-2 block font-semibold">
                Article title *
              </label>
              <input
                id="title"
                name="title"
                required
                maxLength={200}
                defaultValue={article.title}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-2 block font-semibold"
              >
                Short description
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                maxLength={500}
                defaultValue={article.description ?? ""}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="category" className="mb-2 block font-semibold">
                Category
              </label>
              <input
                id="category"
                name="category"
                required
                defaultValue={article.category}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="cover_image_url"
                className="mb-2 block font-semibold"
              >
                Cover image URL
              </label>
              <input
                id="cover_image_url"
                name="cover_image_url"
                type="url"
                defaultValue={article.cover_image_url ?? ""}
                placeholder="https://example.com/image.jpg"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="content" className="mb-2 block font-semibold">
                Article content *
              </label>
              <textarea
                id="content"
                name="content"
                required
                rows={12}
                defaultValue={article.content}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="status" className="mb-2 block font-semibold">
                Publishing status
              </label>
              <select
                id="status"
                name="status"
                defaultValue={article.status}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
              >
                <option value="draft">Save as draft</option>
                <option value="published">Publish article</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
              >
                Save changes
              </button>
              <Link
                href="/admin"
                className="rounded-lg border border-slate-300 px-6 py-3 font-semibold hover:bg-slate-100"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
