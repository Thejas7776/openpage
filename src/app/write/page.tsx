import Link from "next/link";
import SubmitArticleForm from "./SubmitArticleForm";

export default function WriteArticlePage() {
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="text-sm font-semibold text-blue-600 hover:text-blue-800"
        >
          ← Back to OpenPage
        </Link>

        <h1 className="mt-6 text-3xl font-bold">Publish your article</h1>
        <p className="mt-2 leading-7 text-slate-600">
          Share your ideas with the OpenPage community. Articles are published
          immediately and are visible to everyone.
        </p>

        <SubmitArticleForm />
      </div>
    </main>
  );
}
