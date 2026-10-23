"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { markArticleAsPublishedByCurrentVisitor } from "@/lib/published-articles";

export default function SubmitArticleForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [coverImageStatus, setCoverImageStatus] = useState<
    "empty" | "loading" | "loaded" | "failed"
  >("empty");
  const coverImageFileInputRef = useRef<HTMLInputElement>(null);
  const [selectedCoverImageName, setSelectedCoverImageName] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const values = Object.fromEntries(formData.entries());
    const coverImageFileInput = formData.get("cover_image_file");
    const coverImageFile =
      coverImageFileInput instanceof File && coverImageFileInput.size > 0
        ? coverImageFileInput
        : null;
    const submittedCoverImageUrl =
      typeof values.cover_image_url === "string"
        ? values.cover_image_url.trim()
        : "";

    if (
      !coverImageFile &&
      submittedCoverImageUrl &&
      (submittedCoverImageUrl !== coverImageUrl || coverImageStatus !== "loaded")
    ) {
      setError(
        "Wait for the cover image preview to load successfully, or use a direct image URL."
      );
      setSubmitting(false);
      return;
    }

    try {
      let uploadedCoverImageUrl = submittedCoverImageUrl;

      if (coverImageFile instanceof File) {
        const allowedTypes: Record<string, string> = {
          "image/gif": "gif",
          "image/jpeg": "jpg",
          "image/png": "png",
          "image/webp": "webp",
        };
        const extension = allowedTypes[coverImageFile.type];

        if (!extension || coverImageFile.size > 5 * 1024 * 1024) {
          setError("Choose a JPG, PNG, WebP, or GIF image under 5 MB.");
          return;
        }

        const filePath = `${crypto.randomUUID()}.${extension}`;
        const { data, error: uploadError } = await supabase.storage
          .from("openpage-covers")
          .upload(filePath, coverImageFile, {
            cacheControl: "31536000",
            contentType: coverImageFile.type,
            upsert: false,
          });

        if (uploadError) {
          console.error("Cover image upload failed:", uploadError.message);
          setError(
            "Could not upload the cover image. Please check that image storage is configured and try again."
          );
          return;
        }

        uploadedCoverImageUrl = supabase.storage
          .from("openpage-covers")
          .getPublicUrl(data.path).data.publicUrl;
      }

      const response = await fetch("/api/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          author_email:
            typeof values.author_email === "string"
              ? values.author_email.trim()
              : "",
          cover_image_file: undefined,
          cover_image_url: uploadedCoverImageUrl,
        }),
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

      const articleSlug = new URL(result.url, window.location.origin)
        .pathname.split("/")
        .pop();
      if (articleSlug) {
        markArticleAsPublishedByCurrentVisitor(articleSlug);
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
        <label htmlFor="author_email" className="mb-2 block font-semibold">
          Your email *
        </label>
        <input
          id="author_email"
          name="author_email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          className="w-full rounded-lg border border-slate-300 px-4 py-3"
          placeholder="you@example.com"
        />
        <p className="mt-2 text-xs text-slate-500">
          We’ll send a thank-you confirmation when your article is published.
        </p>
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
          value={coverImageUrl}
          disabled={Boolean(selectedCoverImageName)}
          onChange={(event) => {
            const nextUrl = event.target.value.trim();
            setCoverImageUrl(nextUrl);
            setCoverImageStatus(nextUrl ? "loading" : "empty");
          }}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 disabled:bg-slate-100 disabled:text-slate-500"
          placeholder="https://example.com/image.jpg"
        />
        {coverImageUrl && (
          <button
            type="button"
            onClick={() => {
              setCoverImageUrl("");
              setCoverImageStatus("empty");
            }}
            className="mt-2 text-sm font-medium text-red-700 underline hover:text-red-900"
          >
            Clear image URL
          </button>
        )}
        <p className="mt-2 text-xs text-slate-500">
          Optional. Paste a direct, public image URL—not a webpage or sharing
          link. HTTPS is required.
        </p>
        {coverImageUrl && (
          <div className="mt-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={coverImageUrl}
              src={coverImageUrl}
              alt="Cover image preview"
              className={`max-h-56 max-w-full rounded-lg object-contain ${
                coverImageStatus === "failed" ? "hidden" : ""
              }`}
              onLoad={() => setCoverImageStatus("loaded")}
              onError={() => setCoverImageStatus("failed")}
            />
            <p
              role={coverImageStatus === "failed" ? "alert" : undefined}
              className={`mt-2 text-sm ${
                coverImageStatus === "failed"
                  ? "text-red-700"
                  : coverImageStatus === "loaded"
                    ? "text-green-700"
                    : "text-slate-500"
              }`}
            >
              {coverImageStatus === "failed"
                ? "This link did not load as an image. Use a direct image address, or clear the URL to upload a file."
                : coverImageStatus === "loaded"
                  ? "Image preview loaded."
                  : "Loading image preview..."}
            </p>
          </div>
        )}
        <label
          htmlFor="cover_image_file"
          className="mb-2 mt-4 block font-semibold"
        >
          Or upload an image
        </label>
        <input
          id="cover_image_file"
          name="cover_image_file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          disabled={Boolean(coverImageUrl)}
          ref={coverImageFileInputRef}
          onChange={(event) => {
            setSelectedCoverImageName(event.target.files?.[0]?.name ?? "");
            setError("");
          }}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 disabled:bg-slate-100 disabled:text-slate-500"
        />
        {selectedCoverImageName && (
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
            <span className="text-slate-600">{selectedCoverImageName}</span>
            <button
              type="button"
              onClick={() => {
                if (coverImageFileInputRef.current) {
                  coverImageFileInputRef.current.value = "";
                }
                setSelectedCoverImageName("");
              }}
              className="font-medium text-red-700 underline hover:text-red-900"
            >
              Remove selected image
            </button>
          </div>
        )}
        <p className="mt-2 text-xs text-slate-500">
          JPG, PNG, WebP, or GIF; maximum 5 MB. Choose either an image URL or an
          uploaded file. Clear your current choice to switch.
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
