
"use client";

import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

export default function CoverImageUpload() {
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    setMessage("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setMessage("Choose a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please log in again before uploading.");
      }

      const { data: isAdmin, error: adminError } = await supabase.rpc(
        "is_openpage_admin"
      );

      if (adminError || isAdmin !== true) {
        throw new Error("Only OpenPage admins can upload cover images.");
      }

      const extension = file.name.split(".").pop()?.toLowerCase();
      const safeExtension =
        extension && ["jpg", "jpeg", "png", "webp"].includes(extension)
          ? extension
          : file.type === "image/png"
            ? "png"
            : file.type === "image/webp"
              ? "webp"
              : "jpg";

      const filePath = `${user.id}/${crypto.randomUUID()}.${safeExtension}`;

      const { error: uploadError } = await supabase.storage
        .from("openpage-covers")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const { data } = supabase.storage
        .from("openpage-covers")
        .getPublicUrl(filePath);

      const urlInput = document.getElementById(
        "cover_image_url"
      ) as HTMLInputElement | null;

      if (!urlInput) {
        throw new Error("Could not find the cover image URL field.");
      }

      urlInput.value = data.publicUrl;
      setMessage("Image uploaded! Its URL has been added to the form.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Image upload failed."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return (
    <div className="mt-3 space-y-2">
      <label htmlFor="cover_image_file" className="block font-medium">
        Or upload a cover image from your computer
      </label>

      <input
        id="cover_image_file"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={uploading}
        onChange={handleUpload}
        className="block w-full rounded-lg border border-slate-300 p-3 disabled:opacity-50"
      />

      {uploading && (
        <p className="text-sm text-blue-600">Uploading image…</p>
      )}

      {message && (
        <p aria-live="polite" className="text-sm text-slate-600">
          {message}
        </p>
      )}
    </div>
  );
}
