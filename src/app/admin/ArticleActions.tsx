
"use client";

import { useState } from "react";

type ArticleActionsProps = {
  articleId: string;
  status: string;
};

export default function ArticleActions({
  articleId,
  status,
}: ArticleActionsProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "published" ? (
        <form action="/api/admin/articles/status" method="post">
          <input type="hidden" name="article_id" value={articleId} />
          <input type="hidden" name="status" value="draft" />
          <button
            type="submit"
            className="rounded-lg border border-amber-300 px-3 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-50"
          >
            Unpublish
          </button>
        </form>
      ) : (
        <form action="/api/admin/articles/status" method="post">
          <input type="hidden" name="article_id" value={articleId} />
          <input type="hidden" name="status" value="published" />
          <button
            type="submit"
            className="rounded-lg border border-green-300 px-3 py-2 text-sm font-semibold text-green-800 hover:bg-green-50"
          >
            Publish
          </button>
        </form>
      )}

      {confirmDelete ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-2">
          <span className="text-sm text-red-800">
            Delete permanently?
          </span>

          <form action="/api/admin/articles/delete" method="post">
            <input type="hidden" name="article_id" value={articleId} />
            <button
              type="submit"
              className="rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Yes, delete
            </button>
          </form>

          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-100"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
        >
          Delete
        </button>
      )}
    </div>
  );
}
