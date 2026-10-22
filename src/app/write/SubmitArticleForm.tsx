"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SubmitArticleForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const values = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("/api/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result: unknown = await response.json();

      if (
        !response.ok ||
        !result ||
        typeof result !== "object" ||
        !("url" in result) ||
        typeof result.url !== "string"
      ) {
        const message =
          result &&
          typeof result === "object" &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Could not publish your article. Please try again.";
        setError(message);
        return;
      }

      router.push(result.url);
      router.refresh();
    } catch {
      setError("Unable to submit your article. Please check your connection.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div>
        <label htmlFor="author_name" className="mb-2 block font-semibold">
          Your name *
        </label>
        <input
          id="author_name"
          name="author_name"
          required
          maxLength={80}
          autoComplete="name"
          className="w-full rounded-lg border border-slate-300 px-4 py-3"
          placeholder="How should readers know you?"
        />
      </div>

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
          placeholder="Give your article a title"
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
          placeholder="What is your article about?"
        />
      </div>

      <div>
        <label htmlFor="category" className="mb-2 block font-semibold">
          Category *
        </label>
        <input
          id="category"
          name="category"
          required
          maxLength={100}
          defaultValue="Technology"
          className="w-full rounded-lg border border-slate-300 px-4 py-3"
        />
      </div>

      <div>
        <label htmlFor="cover_image_url" className="mb-2 block font-semibold">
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
          Optional. Use an image URL that is publicly accessible over HTTPS.
        </p>
      </div>

      <div>
        <label htmlFor="content" className="mb-2 block font-semibold">
          Article content *
        </label>
        <textarea
          id="content"
          name="content"
          required
          minLength={1}
          maxLength={20_000}
          rows={14}
          className="w-full rounded-lg border border-slate-300 px-4 py-3"
          placeholder="Write your article..."
        />
        <p className="mt-2 text-xs text-slate-500">
          Maximum 20,000 characters. Plain text formatting is supported.
        </p>
      </div>

      <div
        aria-hidden="true"
        className="absolute -left-[10000px] h-px w-px overflow-hidden"
      >
        <label htmlFor="website">Leave this field empty</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Publishing..." : "Publish article"}
      </button>
    </form>
  );
}
