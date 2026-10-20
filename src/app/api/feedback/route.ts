
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export const runtime = "nodejs";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid feedback submission." },
        { status: 400 }
      );
    }

    const input = body as Record<string, unknown>;

    const articleId =
      typeof input.article_id === "string" ? input.article_id.trim() : "";
    const readerName =
      typeof input.reader_name === "string" ? input.reader_name.trim() : "";
    const readerEmail =
      typeof input.reader_email === "string"
        ? input.reader_email.trim().toLowerCase()
        : "";
    const rating = input.rating;
    const feedback =
      typeof input.feedback === "string" ? input.feedback.trim() : "";

    if (
      !articleId ||
      articleId.length > 100 ||
      !readerName ||
      readerName.length > 100 ||
      !emailPattern.test(readerEmail) ||
      readerEmail.length > 254 ||
      typeof rating !== "number" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5 ||
      feedback.length < 3 ||
      feedback.length > 2000
    ) {
      return NextResponse.json(
        { error: "Please check your name, email, rating and feedback." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data: article, error: articleError } = await supabase
      .from("openpage_articles")
      .select("id, title, slug")
      .eq("id", articleId)
      .eq("status", "published")
      .maybeSingle();

    if (articleError) {
      console.error("Article check failed:", articleError.message);
      return NextResponse.json(
        { error: "Could not verify the article. Please try again." },
        { status: 500 }
      );
    }

    if (!article) {
      return NextResponse.json(
        { error: "This article is unavailable for feedback." },
        { status: 404 }
      );
    }

    // Save feedback first. Email failure must not delete feedback.
    const { data: savedFeedback, error: insertError } = await supabase
      .from("openpage_feedback")
      .insert({
        article_id: article.id,
        reader_name: readerName,
        reader_email: readerEmail,
        rating,
        feedback,
        email_status: "pending",
      })
      .select("id")
      .single();

    if (insertError || !savedFeedback) {
      console.error("Feedback insert failed:", insertError?.message);
      return NextResponse.json(
        { error: "Could not save feedback. Please try again." },
        { status: 500 }
      );
    }

    const smtpUser = process.env.SMTP_USER;
    const smtpPassword = process.env.SMTP_APP_PASSWORD;
    const adminEmail = process.env.OPENPAGE_ADMIN_EMAIL;

    if (!smtpUser || !smtpPassword || !adminEmail) {
      console.error("OpenPage Gmail settings are incomplete.");
      return NextResponse.json(
        { message: "Feedback submitted successfully." },
        { status: 201 }
      );
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: smtpUser,
        pass: smtpPassword,
      },
    });

    const results = await Promise.allSettled([
      transporter.sendMail({
        from: { name: "OpenPage", address: smtpUser },
        to: adminEmail,
        replyTo: readerEmail,
        subject: `New feedback on OpenPage: ${article.title}`,
        text: [
          "New article feedback received.",
          "",
          `Article: ${article.title}`,
          `Reader: ${readerName}`,
          `Reader email: ${readerEmail}`,
          `Rating: ${rating}/5`,
          "",
          "Feedback:",
          feedback,
        ].join("\n"),
      }),
      transporter.sendMail({
        from: { name: "OpenPage", address: smtpUser },
        to: readerEmail,
        subject: `Thank you for your feedback — ${article.title}`,
        text: [
          `Hi ${readerName},`,
          "",
          `Thank you for sharing your feedback on "${article.title}" on OpenPage.`,
          "Your feedback has been received successfully.",
          "",
          "Thanks,",
          "The OpenPage Team",
        ].join("\n"),
      }),
    ]);

    const allEmailsSent = results.every(
      (result) => result.status === "fulfilled"
    );

    results.forEach((result, index) => {
      if (result.status === "rejected") {
        console.error(
          `OpenPage email ${index + 1} failed:`,
          result.reason instanceof Error
            ? result.reason.message
            : "Unknown email error"
        );
      }
    });

    const { error: statusError } = await supabase
      .from("openpage_feedback")
      .update({ email_status: allEmailsSent ? "sent" : "failed" })
      .eq("id", savedFeedback.id);

    if (statusError) {
      console.error("Could not update email status:", statusError.message);
    }

    return NextResponse.json(
      { message: "Feedback submitted successfully." },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Feedback request failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      { error: "Invalid request. Please try again." },
      { status: 400 }
    );
  }
}
