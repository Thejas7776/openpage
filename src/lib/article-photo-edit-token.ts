import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

type ArticlePhotoEditPayload = {
  slug: string;
  nonce: string;
};

const slugPattern = /^[a-z0-9-]+-[0-9a-f]{8}$/;

function getSigningKey() {
  const secret =
    process.env.ARTICLE_PHOTO_EDIT_SECRET ?? process.env.SMTP_APP_PASSWORD;

  if (!secret) {
    throw new Error("Article photo edit signing secret is not configured.");
  }

  return createHmac("sha256", secret)
    .update("openpage-article-photo-edit-v1")
    .digest();
}

function sign(payload: string) {
  return createHmac("sha256", getSigningKey())
    .update(payload)
    .digest("base64url");
}

export function createArticlePhotoEditToken(slug: string) {
  if (!slugPattern.test(slug)) {
    throw new Error("Cannot create photo edit token for an invalid article slug.");
  }

  const payload = Buffer.from(
    JSON.stringify({ slug, nonce: randomBytes(32).toString("base64url") })
  ).toString("base64url");

  return `${payload}.${sign(payload)}`;
}

export function verifyArticlePhotoEditToken(
  token: unknown
): ArticlePhotoEditPayload | null {
  if (typeof token !== "string" || token.length > 2048) {
    return null;
  }

  const [payload, signature, extraPart] = token.split(".");
  if (!payload || !signature || extraPart !== undefined) {
    return null;
  }

  let expectedSignature: Buffer;
  let suppliedSignature: Buffer;
  try {
    expectedSignature = Buffer.from(sign(payload), "base64url");
    suppliedSignature = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }

  if (
    suppliedSignature.length !== expectedSignature.length ||
    !timingSafeEqual(suppliedSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !("slug" in parsed) ||
      typeof parsed.slug !== "string" ||
      !slugPattern.test(parsed.slug) ||
      !("nonce" in parsed) ||
      typeof parsed.nonce !== "string" ||
      !/^[A-Za-z0-9_-]{40,60}$/.test(parsed.nonce)
    ) {
      return null;
    }

    return { slug: parsed.slug, nonce: parsed.nonce };
  } catch {
    return null;
  }
}
