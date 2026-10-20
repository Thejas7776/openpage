
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import CoverImageUpload from "./CoverImageUpload";

export default async function NewArticlePage() {
  await connection();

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
    redirect("/admin/login");
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/admin"
          className="text-sm font-semibold text-blue-600 hover:text-blue-800"
        >
          ← Back to dashboard
        </Link>

        <h1 className="mt-6 text-3xl font-bold">
          Create a new article
        </h1>

        <p className="mt-2 text-slate-600">
          Write your article and save it as a draft or publish it.
        </p>

        <form
          action="/api/admin/articles"
          method="POST"
          className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div>
            <label htmlFor="title" className="mb-2 block font-semibold">
              Article title *
            </label>
            <input
              id="title"
              name="title"
              required
              maxLength={200}
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
              placeholder="Enter your article title"
            />
          </div>

          <div>
            <label htmlFor="description" className="mb-2 block font-semibold">
              Short description
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              maxLength={500}
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
              placeholder="Briefly describe the article"
            />
          </div>

          <div>
            <label htmlFor="category" className="mb-2 block font-semibold">
              Category
            </label>
            <input
              id="category"
              name="category"
              defaultValue="Technology"
              required
              maxLength={100}
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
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
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
              placeholder="https://example.com/image.jpg"
            />
            <p className="mt-2 text-xs text-slate-500">
              Paste a public image URL, or upload an image below.
            </p>

            <CoverImageUpload />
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
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
              placeholder="Write your complete article here..."
            />
          </div>

          <div>
            <label htmlFor="status" className="mb-2 block font-semibold">
              Publishing status
            </label>
            <select
              id="status"
              name="status"
              defaultValue="draft"
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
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
              Save article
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
    </main>
  );
}
