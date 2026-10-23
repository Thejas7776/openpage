
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import PDFDocument from "pdfkit";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import {
  improvementOptions,
  positiveFeedbackOptions,
} from "@/lib/feedback-options";

export const runtime = "nodejs";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createFeedbackPdf({
  feedbackId,
  readerName,
  readerEmail,
  rating,
  selectedReasons,
  feedback,
  articleTitle,
  submittedAt,
}: {
  feedbackId: string;
  readerName: string;
  readerEmail: string;
  rating: number;
  selectedReasons: string[];
  feedback: string;
  articleTitle: string | null;
  submittedAt: Date;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const document = new PDFDocument({
      size: "A4",
      margin: 48,
      bufferPages: true,
    });
    const chunks: Buffer[] = [];
    const left = document.page.margins.left;
    const right = document.page.width - document.page.margins.right;
    const tableWidth = right - left;
    const labelWidth = 132;
    const valueWidth = tableWidth - labelWidth;
    const padding = 10;
    const bottom = document.page.height - document.page.margins.bottom;

    document.on("data", (chunk: Buffer) => chunks.push(chunk));
    document.on("end", () => resolve(Buffer.concat(chunks)));
    document.on("error", reject);

    const drawPageHeader = (continued = false) => {
      document
        .save()
        .rect(0, 0, document.page.width, 112)
        .fill("#172554")
        .restore();
      document
        .fillColor("#ffffff")
        .font("Helvetica-Bold")
        .fontSize(10)
        .text("OPENPAGE", left, 30, { characterSpacing: 1.4 });
      document
        .fontSize(22)
        .text(continued ? "Feedback report (continued)" : "Feedback report", left, 50);
      if (!continued) {
        document
          .fillColor("#cbd5e1")
          .font("Helvetica")
          .fontSize(10)
          .text("Reader submission details", left, 82);
      }
      document.fillColor("#0f172a");
      return 130;
    };

    const drawTableHeading = (y: number) => {
      document
        .rect(left, y, tableWidth, 28)
        .fill("#e2e8f0")
        .stroke("#cbd5e1");
      document
        .fillColor("#334155")
        .font("Helvetica-Bold")
        .fontSize(9)
        .text("FIELD", left + padding, y + 9);
      document.text("SUBMISSION DETAILS", left + labelWidth + padding, y + 9);
      document
        .moveTo(left + labelWidth, y)
        .lineTo(left + labelWidth, y + 28)
        .stroke("#cbd5e1");
      document.fillColor("#0f172a");
      return y + 28;
    };

    let y = drawTableHeading(drawPageHeader());

    const rows = [
      { label: "Feedback ID", value: feedbackId },
      { label: "Submitted", value: submittedAt.toLocaleString("en-IN") },
      { label: "Reader name", value: readerName },
      { label: "Reader email", value: readerEmail },
      { label: "Rating", value: `${rating} / 5` },
      { label: "About", value: articleTitle ?? "OpenPage website" },
      {
        label: rating >= 4 ? "What the reader enjoyed" : "Suggested improvements",
        options: selectedReasons,
      },
      {
        label: "Additional comments",
        value: feedback || "No additional comments",
      },
    ];

    rows.forEach((row, index) => {
      const { label } = row;
      const options = "options" in row ? (row.options ?? []) : null;
      document.font("Helvetica").fontSize(10);
      const labelHeight = document.heightOfString(label, {
        width: labelWidth - padding * 2,
        lineGap: 3,
      });
      const optionHeights =
        options !== null
          ? options.map((option) =>
              document.heightOfString(option, {
                width: valueWidth - padding * 2 - 16,
                lineGap: 3,
              })
            )
          : [];
      const valueHeight =
        options !== null
          ? options.length > 0
            ? optionHeights.reduce((height, itemHeight) => height + itemHeight + 6, -6)
            : document.heightOfString("No options selected", {
                width: valueWidth - padding * 2,
                lineGap: 3,
              })
          : document.heightOfString(row.value ?? "", {
              width: valueWidth - padding * 2,
              lineGap: 3,
            });
      const rowHeight = Math.max(labelHeight, valueHeight) + padding * 2;

      if (y + rowHeight > bottom) {
        document.addPage();
        y = drawTableHeading(drawPageHeader(true));
      }

      document
        .rect(left, y, tableWidth, rowHeight)
        .fillAndStroke(index % 2 === 0 ? "#ffffff" : "#f8fafc", "#cbd5e1");
      document
        .moveTo(left + labelWidth, y)
        .lineTo(left + labelWidth, y + rowHeight)
        .stroke("#cbd5e1");
      document
        .fillColor("#475569")
        .font("Helvetica-Bold")
        .fontSize(9)
        .text(label, left + padding, y + padding, {
          width: labelWidth - padding * 2,
          lineGap: 3,
        });
      const valueX = left + labelWidth + padding;
      const valueY = y + padding;
      document.fillColor("#0f172a").font("Helvetica").fontSize(10);

      if (options && options.length > 0) {
        let optionY = valueY;

        options.forEach((option, optionIndex) => {
          const checkboxY = optionY + 1;
          document
            .lineWidth(0.8)
            .rect(valueX, checkboxY, 9, 9)
            .stroke("#334155")
            .moveTo(valueX + 2, checkboxY + 5)
            .lineTo(valueX + 4, checkboxY + 7)
            .lineTo(valueX + 8, checkboxY + 2)
            .lineWidth(1.2)
            .stroke("#0f172a");

          document.text(option, valueX + 16, optionY, {
            width: valueWidth - padding * 2 - 16,
            lineGap: 3,
          });
          optionY += optionHeights[optionIndex] + 6;
        });
      } else {
        const value =
          options !== null ? "No options selected" : (row.value ?? "");
        document.text(value, valueX, valueY, {
          width: valueWidth - padding * 2,
          lineGap: 3,
        });
      }

      y += rowHeight;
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
    const selectedReasonsInput = input.selected_reasons;
    const allowedReasons =
      typeof rating === "number" && rating >= 4
        ? positiveFeedbackOptions
        : improvementOptions;
    const selectedReasons =
      Array.isArray(selectedReasonsInput) &&
      selectedReasonsInput.every(
        (reason): reason is string =>
          typeof reason === "string" &&
          allowedReasons.some((allowedReason) => allowedReason === reason)
      )
        ? [...new Set(selectedReasonsInput)]
        : null;
    const storedFeedback = [
      ...(selectedReasons && selectedReasons.length > 0
        ? [
            `Selected options:\n${selectedReasons
              .map((reason) => `- ${reason}`)
              .join("\n")}`,
          ]
        : []),
      ...(feedback ? [`Additional comments:\n${feedback}`] : []),
    ].join("\n\n");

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
      selectedReasons === null ||
      (feedback.length < 3 && selectedReasons.length === 0) ||
      storedFeedback.length > 2000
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
        message: storedFeedback,
        feedback: storedFeedback,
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
          adminEmailSent: false,
          thankYouEmailSent: false,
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
      selectedReasons,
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
          "The formatted feedback report is attached as a PDF.",
          "",
          ...(article ? [`Article: ${article.title}`] : []),
          `Reader: ${readerName}`,
          `Reader email: ${readerEmail}`,
          `Rating: ${rating}/5`,
          ...(selectedReasons.length > 0
            ? [
                "",
                rating >= 4 ? "What the reader enjoyed:" : "Suggested improvements:",
                ...selectedReasons.map((reason) => `- ${reason}`),
              ]
            : []),
          "",
          "Additional comments:",
          feedback || "None",
        ].join("\n"),
        attachments: [
          {
            filename: `openpage-feedback-table-${feedbackId}.pdf`,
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

    const emailWasAccepted = (
      result: (typeof results)[number],
      recipient: string
    ) =>
      result.status === "fulfilled" &&
      (result.value.accepted ?? []).some(
        (acceptedAddress) =>
          acceptedAddress.toLowerCase() === recipient.toLowerCase()
      );
    const adminEmailSent = emailWasAccepted(results[0], adminEmail);
    const thankYouEmailSent = emailWasAccepted(results[1], readerEmail);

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
      } else {
        const recipient = index === 0 ? adminEmail : readerEmail;
        if (!emailWasAccepted(result, recipient)) {
          console.error(
            index === 0
              ? "SMTP did not accept the OpenPage admin email recipient:"
              : "SMTP did not accept the OpenPage reader email recipient:",
            {
              rejected: result.value.rejected,
              pending: result.value.pending,
              response: result.value.response,
            }
          );
        }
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
        message:
          "Feedback saved and both emails were accepted by the mail server. If the thank-you email is not in your inbox, check your spam or promotions folder.",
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
