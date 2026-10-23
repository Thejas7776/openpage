"use client";

import { useState } from "react";

type CoverImageProps = {
  src: string;
  alt: string;
  className: string;
  fallbackClassName: string;
  loading?: "eager" | "lazy";
};

export default function CoverImage({
  src,
  alt,
  className,
  fallbackClassName,
  loading = "lazy",
}: CoverImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={`${alt} image unavailable`}
        className={`${className} ${fallbackClassName}`}
      >
        Image unavailable
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      fetchPriority={loading === "eager" ? "high" : "auto"}
      onError={() => setFailedSrc(src)}
    />
  );
}
