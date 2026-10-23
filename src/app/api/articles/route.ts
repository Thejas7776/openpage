
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { revalidatePath, revalidateTag } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { publishedArticlesCacheTag } from "@/lib/public-articles";
import { createArticlePhotoEditToken } from "@/lib/article-photo-edit-token";

const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 500;
const MAX_AUTHOR_LENGTH = 80;
const MAX_AUTHOR_EMAIL_LENGTH = 254;
const MAX_CATEGORY_LENGTH = 100;
const MAX_CONTENT_LENGTH = 20_000;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const authorName =
    typeof input.author_name === "string" ? input.author_name.trim() : "";
  const authorEmail =
    typeof input.author_email === "string"
      ? input.author_email.trim().toLowerCase()
      : "";
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const description =
    typeof input.description === "string" ? input.description.trim() : "";
  const category =
    typeof input.category === "string" ? input.category.trim() : "";
  const content = typeof input.content === "string" ? input.content.trim() : "";
  const coverImage =
    typeof input.cover_image_url === "string"
      ? input.cover_image_url.trim()
      : "";
  const honeypot = typeof input.website === "string" ? input.website.trim() : "";

  if (honeypot) {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }

  if (
    authorName.length < 1 ||
    authorName.length > MAX_AUTHOR_LENGTH ||
    !emailPattern.test(authorEmail) ||
    authorEmail.length > MAX_AUTHOR_EMAIL_LENGTH ||
    title.length < 1 ||
    title.length > MAX_TITLE_LENGTH ||
    description.length > MAX_DESCRIPTION_LENGTH ||
    category.length < 1 ||
    category.length > MAX_CATEGORY_LENGTH ||
    content.length < 1 ||
    content.length > MAX_CONTENT_LENGTH
  ) {
    return NextResponse.json(
      { error: "Please check the required fields and their maximum lengths." },
      { status: 400 }
    );
  }

  let coverImageUrl: string | null = null;
  if (coverImage) {
    try {
      const parsedUrl = new URL(coverImage);
      if (parsedUrl.protocol !== "https:") {
        throw new Error("HTTPS required");
      }
      coverImageUrl = parsedUrl.toString();
    } catch {
      return NextResponse.json(
        { error: "Enter a valid HTTPS cover image URL." },
        { status: 400 }
      );
    }
  }

  const slug =
    title
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 150) +
    "-" +
    crypto.randomUUID().slice(0, 8);

  const supabase = await createSupabaseServerClient();
  const { error: insertError } = await supabase
    .from("openpage_articles")
    .insert({
      title,
      slug,
      description: description || null,
      category,
      content,
      cover_image_url: coverImageUrl,
      status: "published",
      author_name: authorName,
      published_at: new Date().toISOString(),
    });

  if (insertError) {
    console.error("Public article submission failed:", {
      code: insertError.code,
      message: insertError.message,
      details: insertError.details,
      hint: insertError.hint,
    });

    const errorMessage =
      insertError.code === "42703" || insertError.code === "PGRST204"
        ? "The database is missing a publishing column. Run the OpenPage table publishing migration in Supabase SQL Editor."
        : insertError.code === "42501"
          ? "Supabase denied public publishing. Run the OpenPage table publishing migration."
          : insertError.code === "23502"
            ? "A required database column is not configured for public articles. Check the OpenPage table publishing migration."
            : insertError.code === "23514"
              ? "The database rejected one of the article fields. Check the required columns and constraints in openpage_articles."
              : "Could not publish your article. Please try again later.";

    const displayError =
      process.env.NODE_ENV === "development"
        ? `${errorMessage} (Supabase ${insertError.code}: ${insertError.message})`
        : errorMessage;

    return NextResponse.json({ error: displayError }, { status: 500 });
  }

  revalidatePath("/");
  revalidatePath("/articles");
  revalidatePath(`/articles/${slug}`);
  revalidateTag(publishedArticlesCacheTag, { expire: 0 });

  let confirmationEmailSent = false;
  const smtpUser = process.env.SMTP_USER;
  const smtpPassword = process.env.SMTP_APP_PASSWORD;

  if (!smtpUser || !smtpPassword) {
    console.error(
      "Article published, but publisher confirmation email settings are incomplete."
    );
  } else {
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: smtpUser,
          pass: smtpPassword,
        },
      });
      const photoEditToken = createArticlePhotoEditToken(slug);
      const photoEditUrl = new URL("/articles/manage-photo", request.url);
      photoEditUrl.searchParams.set("token", photoEditToken);
      const result = await transporter.sendMail({
        from: { name: "OpenPage", address: smtpUser },
        to: authorEmail,
        subject: `Thank you for publishing on OpenPage, ${authorName}!`,
        text: [
          `Hi ${authorName},`,
          "",
          `Thank you for using OpenPage to publish your article, "${title}".`,
          "We appreciate you sharing your work with our readers, and we hope they enjoy reading it.",
          "",
          `Read your article: ${new URL(`/articles/${slug}`, request.url).toString()}`,
          "",
          `You can edit your article details and update or remove its cover photo at any time using this private link:`,
          photoEditUrl.toString(),
          "",
          "Thanks for being part of OpenPage.",
          "",
          "The OpenPage Team",
        ].join("\n"),
      });

      confirmationEmailSent = (result.accepted ?? []).some(
        (acceptedAddress) =>
          acceptedAddress.toLowerCase() === authorEmail
      );

      if (!confirmationEmailSent) {
        console.error(
          "Publisher confirmation email recipient was not accepted:",
          {
            rejected: result.rejected,
            pending: result.pending,
            response: result.response,
          }
        );
      }
    } catch (emailError) {
      console.error(
        "Could not send publisher confirmation email:",
        emailError instanceof Error ? emailError.message : "Unknown email error"
      );
    }
  }

  return NextResponse.json(
    { url: `/articles/${slug}`, confirmationEmailSent },
    { status: 201 }
  );
}
