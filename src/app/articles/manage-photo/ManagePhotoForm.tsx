"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type ArticleDetails = {
  title: string;
  description: string | null;
  category: string;
  content: string;
  cover_image_url: string | null;
};

type ManagePhotoFormProps = {
  token: string;
};

export default function ManagePhotoForm({ token }: ManagePhotoFormProps) {
  const [article, setArticle] = useState<ArticleDetails | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadArticle() {
      try {
        const response = await fetch("/api/articles/photo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "load", token }),
        });
        const result: unknown = await response.json();

        if (!response.ok) {
          throw new Error(
            result &&
              typeof result === "object" &&
              "error" in result &&
              typeof result.error === "string"
              ? result.error
              : "Could not open this photo edit link."
          );
        }

        if (
          result &&
          typeof result === "object" &&
          "article" in result &&
          result.article &&
          typeof result.article === "object" &&
          "title" in result.article &&
          typeof result.article.title === "string" &&
          "description" in result.article &&
          (typeof result.article.description === "string" ||
            result.article.description === null) &&
          "category" in result.article &&
          typeof result.article.category === "string" &&
          "content" in result.article &&
          typeof result.article.content === "string" &&
          "cover_image_url" in result.article &&
          (typeof result.article.cover_image_url === "string" ||
            result.article.cover_image_url === null)
        ) {
          if (!cancelled) {
            const loadedArticle = result.article as ArticleDetails;
            setArticle(loadedArticle);
            setImageUrl(loadedArticle.cover_image_url ?? "");
          }
        } else {
          throw new Error("The article response was invalid.");
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not open this photo edit link."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadArticle();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function savePhoto(nextImageUrl: string) {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/articles/photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update",
          token,
          title: article?.title ?? "",
          description: article?.description ?? "",
          category: article?.category ?? "",
          content: article?.content ?? "",
          cover_image_url: nextImageUrl,
        }),
      });
      const result: unknown = await response.json();

      if (!response.ok) {
        throw new Error(
          result &&
            typeof result === "object" &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "Could not update the photo."
        );
      }

      setArticle((current) =>
        current
          ? { ...current, cover_image_url: nextImageUrl || null }
          : current
      );
      setImageUrl(nextImageUrl);
      setMessage(
        nextImageUrl
          ? "The article cover photo has been updated."
          : "The article cover photo has been removed."
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not update the photo."
      );
    } finally {
      setSaving(false);
    }
  }

  async function uploadPhoto(file: File) {
    const allowedTypes: Record<string, string> = {
      "image/gif": "gif",
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };
    const extension = allowedTypes[file.type];

    if (!extension || file.size > 5 * 1024 * 1024) {
      setError("Choose a JPG, PNG, WebP, or GIF image under 5 MB.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const filePath = `${crypto.randomUUID()}.${extension}`;
      const { data, error: uploadError } = await supabase.storage
        .from("openpage-covers")
        .upload(filePath, file, {
          cacheControl: "31536000",
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const publicUrl = supabase.storage
        .from("openpage-covers")
        .getPublicUrl(data.path).data.publicUrl;
      await savePhoto(publicUrl);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? `Could not upload the photo: ${uploadError.message}`
          : "Could not upload the photo."
      );
      setSaving(false);
    }
  }

  if (loading) {
    return <p role="status">Loading article details...</p>;
  }

  if (error && !article) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">
        {error}
      </p>
    );
  }

  if (!article) {
    return <p role="alert">Could not load the article.</p>;
  }

  return (
    <section className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-xl font-bold">{article.title}</h2>
        <p className="mt-2 text-sm text-slate-600">
          Edit your article details and update, replace, or remove its cover
          photo.
        </p>
      </div>

      <div>
        <label htmlFor="article_title" className="mb-2 block font-semibold">
          Title
        </label>
        <input
          id="article_title"
          value={article.title}
          maxLength={200}
          onChange={(event) =>
            setArticle({ ...article, title: event.target.value })
          }
          className="w-full rounded-lg border border-slate-300 px-4 py-3"
        />
      </div>

      <div>
        <label
          htmlFor="article_description"
          className="mb-2 block font-semibold"
        >
          Short description
        </label>
        <textarea
          id="article_description"
          value={article.description ?? ""}
          maxLength={500}
          rows={3}
          onChange={(event) =>
            setArticle({ ...article, description: event.target.value })
          }
          className="w-full rounded-lg border border-slate-300 px-4 py-3"
        />
      </div>

      <div>
        <label htmlFor="article_category" className="mb-2 block font-semibold">
          Category
        </label>
        <input
          id="article_category"
          value={article.category}
          maxLength={100}
          onChange={(event) =>
            setArticle({ ...article, category: event.target.value })
          }
          className="w-full rounded-lg border border-slate-300 px-4 py-3"
        />
      </div>

      <div>
        <label htmlFor="article_content" className="mb-2 block font-semibold">
          Article content
        </label>
        <textarea
          id="article_content"
          value={article.content}
          maxLength={20_000}
          rows={14}
          onChange={(event) =>
            setArticle({ ...article, content: event.target.value })
          }
          className="w-full rounded-lg border border-slate-300 px-4 py-3"
        />
      </div>

      {article.cover_image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={article.cover_image_url}
          alt={`Current cover for ${article.title}`}
          className="max-h-64 rounded-lg object-contain"
        />
      )}

      <div>
        <label htmlFor="cover_image_url" className="mb-2 block font-semibold">
          New image URL
        </label>
        <input
          id="cover_image_url"
          type="url"
          value={imageUrl}
          onChange={(event) => setImageUrl(event.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-3"
          placeholder="https://example.com/image.jpg"
        />
        <button
          type="button"
          disabled={saving || !imageUrl.trim()}
          onClick={() => void savePhoto(imageUrl.trim())}
          className="mt-3 rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save image URL"}
        </button>
      </div>

      <button
        type="button"
        disabled={saving}
        onClick={() => void savePhoto(imageUrl.trim())}
        className="rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save article details"}
      </button>

      <div>
        <label htmlFor="cover_image_file" className="mb-2 block font-semibold">
          Or upload a new image
        </label>
        <input
          id="cover_image_file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          disabled={saving}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              void uploadPhoto(file);
              event.target.value = "";
            }
          }}
          className="w-full rounded-lg border border-slate-300 px-4 py-3"
        />
        <p className="mt-2 text-xs text-slate-500">
          JPG, PNG, WebP, or GIF; maximum 5 MB.
        </p>
      </div>

      <button
        type="button"
        disabled={saving || !article.cover_image_url}
        onClick={() => void savePhoto("")}
        className="rounded-lg border border-red-300 px-5 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
      >
        Remove cover photo
      </button>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          {message}
        </p>
      )}
    </section>
  );
}
