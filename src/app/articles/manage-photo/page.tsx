import Link from "next/link";
import ManagePhotoForm from "./ManagePhotoForm";

export default async function ManageArticlePhotoPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const editToken = typeof token === "string" ? token : "";

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="text-sm font-semibold text-blue-600 hover:text-blue-800"
        >
          ← Back to OpenPage
        </Link>

        <h1 className="mt-6 text-3xl font-bold">Manage your article</h1>
        <p className="mt-2 leading-7 text-slate-600">
          Use the private link from your publishing confirmation email to edit
          your article details and manage its cover photo.
        </p>

        {editToken ? (
          <ManagePhotoForm token={editToken} />
        ) : (
          <p role="alert" className="mt-6 rounded-lg bg-red-50 p-4 text-red-800">
            The photo edit link is missing its access token. Open the full link
            from your publishing confirmation email.
          </p>
        )}
      </div>
    </main>
  );
}
