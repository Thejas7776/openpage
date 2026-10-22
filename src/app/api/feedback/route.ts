
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import PDFDocument from "pdfkit";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export const runtime = "nodejs";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createFeedbackPdf({
  feedbackId,
  readerName,
  readerEmail,
  rating,
  feedback,
  articleTitle,
  submittedAt,
}: {
  feedbackId: string;
  readerName: string;
  readerEmail: string;
  rating: number;
  feedback: string;
  articleTitle: string | null;
  submittedAt: Date;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const document = new PDFDocument({ margin: 56 });
    const chunks: Buffer[] = [];

    document.on("data", (chunk: Buffer) => chunks.push(chunk));
    document.on("end", () => resolve(Buffer.concat(chunks)));
    document.on("error", reject);

    document
      .fontSize(20)
      .font("Helvetica-Bold")
      .text("OpenPage Feedback");
    document.moveDown();
    document.fontSize(11).font("Helvetica");
    document.text(`Feedback ID: ${feedbackId}`);
    document.text(`Submitted: ${submittedAt.toLocaleString("en-IN")}`);
    document.text(`From: ${readerName} <${readerEmail}>`);
    document.text(`Rating: ${rating} / 5`);
    document.text(`About: ${articleTitle ?? "OpenPage website"}`);
    document.moveDown();
    document.font("Helvetica-Bold").text("Feedback message");
    document.moveDown(0.5);
    document.font("Helvetica").text(feedback, {
      width: 480,
      lineGap: 4,
    });
    document.end();
  });
}

export async function POST(request: Request) {
  let feedbackSaved = false;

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
      (articleId.length > 0 && articleId.length > 100) ||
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

    let article: { id: string; title: string; slug: string } | null = null;

    if (articleId) {
      const { data, error: articleError } = await supabase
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

      if (!data) {
        return NextResponse.json(
          { error: "This article is unavailable for feedback." },
          { status: 404 }
        );
      }

      article = data;
    }

    // Save feedback first. Email failure must not delete feedback.
    const feedbackId = crypto.randomUUID();
    const { error: insertError } = await supabase
      .from("openpage_feedback")
      .insert({
        id: feedbackId,
        article_id: article?.id ?? null,
        reader_name: readerName,
        reader_email: readerEmail,
        rating,
        message: feedback,
        feedback,
        email_status: "pending",
      });

    if (insertError) {
      console.error("Feedback insert failed:", {
        code: insertError.code,
        message: insertError.message,
        details: insertError.details,
        hint: insertError.hint,
      });
      const message =
        insertError.code === "42501"
          ? "Supabase blocked the feedback save. Apply the OpenPage feedback permissions migration."
          : insertError.code === "23502"
            ? "The feedback table has a required field that this form does not provide. Check the OpenPage feedback table schema."
            : insertError.code === "42703" || insertError.code === "PGRST204"
              ? "The feedback table is missing a required column. Check the OpenPage feedback table schema."
              : "Could not save feedback. Please try again.";
      return NextResponse.json(
        {
          error:
            process.env.NODE_ENV === "development"
              ? `${message} (Supabase ${insertError.code}: ${insertError.message})`
              : message,
        },
        { status: 500 }
      );
    }
    feedbackSaved = true;

    const smtpUser = process.env.SMTP_USER;
    const smtpPassword = process.env.SMTP_APP_PASSWORD;
    const adminEmail = process.env.OPENPAGE_ADMIN_EMAIL;

    if (!smtpUser || !smtpPassword || !adminEmail) {
      console.error("OpenPage Gmail settings are incomplete.");
      return NextResponse.json(
        {
          message:
            "Feedback saved. Email notifications are not configured on the server.",
          emailSent: false,
        },
        { status: 201 }
      );
    }

    const submittedAt = new Date();
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: smtpUser,
        pass: smtpPassword,
      },
    });
    const feedbackPdf = await createFeedbackPdf({
      feedbackId,
      readerName,
      readerEmail,
      rating,
      feedback,
      articleTitle: article?.title ?? null,
      submittedAt,
    });

    const results = await Promise.allSettled([
      transporter.sendMail({
        from: { name: "OpenPage", address: smtpUser },
        to: adminEmail,
        replyTo: readerEmail,
        subject: article
          ? `New feedback on OpenPage: ${article.title}`
          : "New website feedback on OpenPage",
        text: [
          article
            ? "New article feedback received."
            : "New website feedback received.",
          "",
          ...(article ? [`Article: ${article.title}`] : []),
          `Reader: ${readerName}`,
          `Reader email: ${readerEmail}`,
          `Rating: ${rating}/5`,
          "",
          "Feedback:",
          feedback,
        ].join("\n"),
        attachments: [
          {
            filename: `openpage-feedback-${feedbackId}.pdf`,
            content: feedbackPdf,
            contentType: "application/pdf",
          },
        ],
      }),
      transporter.sendMail({
        from: { name: "OpenPage", address: smtpUser },
        to: readerEmail,
        subject: article
          ? `Thank you for your feedback — ${article.title}`
          : "Thank you for your feedback — OpenPage",
        text: [
          `Hi ${readerName},`,
          "",
          article
            ? `Thank you for sharing your feedback on "${article.title}" on OpenPage.`
            : "Thank you for sharing your feedback about OpenPage.",
          "Your feedback has been received successfully.",
          "",
          "Thanks,",
          "The OpenPage Team",
        ].join("\n"),
      }),
    ]);

    const adminEmailSent = results[0].status === "fulfilled";
    const thankYouEmailSent = results[1].status === "fulfilled";

    results.forEach((result, index) => {
      if (result.status === "rejected") {
        const reason =
          result.reason instanceof Error
            ? {
                name: result.reason.name,
                message: result.reason.message,
              }
            : { message: String(result.reason) };
        console.error(
          index === 0
            ? "OpenPage admin feedback email failed:"
            : "OpenPage user thank-you email failed:",
          reason
        );
      }
    });

    if (!adminEmailSent || !thankYouEmailSent) {
      const deliveryMessage =
        adminEmailSent && !thankYouEmailSent
          ? "Feedback saved and admin notified, but the thank-you email to you could not be sent."
          : !adminEmailSent && thankYouEmailSent
            ? "Feedback saved and the thank-you email was sent, but the admin notification could not be sent."
            : "Feedback saved, but neither notification email could be sent.";

      return NextResponse.json(
        {
          message: deliveryMessage,
          adminEmailSent,
          thankYouEmailSent,
        },
        { status: 201 }
      );
    }

    return NextResponse.json(
      {
        message: "Feedback saved and both notification emails sent.",
        adminEmailSent: true,
        thankYouEmailSent: true,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Feedback request failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      feedbackSaved
        ? {
            message:
            "Feedback saved, but email notifications could not be completed. Check the OpenPage server logs for the SMTP error.",
          adminEmailSent: false,
          thankYouEmailSent: false,
        }
        : { error: "Could not process feedback. Please check your details and try again." },
      { status: feedbackSaved ? 201 : 500 }
    );
  }
}
