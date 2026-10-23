
"use client";

import {
  useCallback,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  improvementOptions,
  positiveFeedbackOptions,
} from "@/lib/feedback-options";
import {
  subscribeToPublishedArticleMarkers,
  wasArticlePublishedByCurrentVisitor,
} from "@/lib/published-articles";

type FeedbackFormProps = {
  articleId?: string;
  articleSlug?: string;
};

export default function FeedbackForm({
  articleId,
  articleSlug,
}: FeedbackFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [rating, setRating] = useState(5);
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const getIsPublisher = useCallback(
    () =>
      articleSlug
        ? wasArticlePublishedByCurrentVisitor(articleSlug)
        : false,
    [articleSlug]
  );
  const isPublisher = useSyncExternalStore(
    subscribeToPublishedArticleMarkers,
    getIsPublisher,
    () => false
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    setSuccess(false);

    const trimmedFeedback = feedback.trim();
    const submittedFeedback = [
      ...(selectedReasons.length > 0
        ? [`Selected options:\n${selectedReasons.map((reason) => `- ${reason}`).join("\n")}`]
        : []),
      ...(trimmedFeedback ? [`Additional comments:\n${trimmedFeedback}`] : []),
    ].join("\n\n");

    if (submittedFeedback.length < 3 || submittedFeedback.length > 2000) {
      setMessage(
        submittedFeedback.length > 2000
          ? "Please shorten your comments so the total feedback is under 2,000 characters."
          : "Select at least one option or enter a comment."
      );
      setSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          article_id: articleId,
          reader_name: name.trim(),
          reader_email: email.trim(),
          rating,
          feedback: trimmedFeedback,
          selected_reasons: selectedReasons,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not submit feedback.");
      }

      const adminEmailSent =
        result && typeof result === "object" && "adminEmailSent" in result
          ? result.adminEmailSent === true
          : null;
      const thankYouEmailSent =
        result && typeof result === "object" && "thankYouEmailSent" in result
          ? result.thankYouEmailSent === true
          : null;
      const responseMessage =
        result && typeof result === "object" && "message" in result &&
        typeof result.message === "string"
          ? result.message
          : "Feedback submitted.";

      if (adminEmailSent === false || thankYouEmailSent === false) {
        setSuccess(false);
        setMessage(responseMessage);
      } else {
        setSuccess(true);
        setMessage(responseMessage);
      }
      setName("");
      setEmail("");
      setRating(5);
      setSelectedReasons([]);
      setFeedback("");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (isPublisher) {
    return null;
  }

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <h2 className="text-2xl font-bold">Share your feedback</h2>
      <p className="mt-2 text-slate-600">
        {articleId
          ? "Tell us what you thought about this article."
          : "Tell us what you think about OpenPage."}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label htmlFor="reader_name" className="mb-2 block font-semibold">
            Your name *
          </label>
          <input
            id="reader_name"
            required
            maxLength={100}
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3"
            placeholder="Enter your name"
          />
        </div>

        <div>
          <label htmlFor="reader_email" className="mb-2 block font-semibold">
            Email address *
          </label>
          <input
            id="reader_email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3"
            placeholder="you@example.com"
          />
        </div>

        <fieldset>
          <legend className="mb-2 font-semibold">Your rating *</legend>
          <div className="flex gap-2" role="group" aria-label="Article rating">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  if ((rating <= 3) !== (value <= 3)) {
                    setSelectedReasons([]);
                  }
                  setRating(value);
                }}
                aria-pressed={rating === value}
                aria-label={`${value} star${value === 1 ? "" : "s"}`}
                className={`text-3xl ${
                  value <= rating ? "text-amber-500" : "text-slate-300"
                }`}
              >
                ★
              </button>
            ))}
            <span className="self-center text-sm text-slate-600">
              {rating} out of 5
            </span>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-semibold">
            {rating >= 4
              ? `Thank you for your ${rating}-star rating! What did you enjoy?`
              : "What improvements would make your experience better?"}
          </legend>
          <p className="mb-3 text-sm text-slate-600">
            Select all that apply.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(rating >= 4 ? positiveFeedbackOptions : improvementOptions).map(
              (option) => (
                <label
                  key={option}
                  className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={selectedReasons.includes(option)}
                    onChange={(event) => {
                      setSelectedReasons((current) =>
                        event.target.checked
                          ? [...current, option]
                          : current.filter((reason) => reason !== option)
                      );
                    }}
                    className="mt-1 h-4 w-4 accent-blue-600"
                  />
                  <span className="text-sm text-slate-700">{option}</span>
                </label>
              )
            )}
          </div>
        </fieldset>

        <div>
          <label htmlFor="reader_feedback" className="mb-2 block font-semibold">
            {rating >= 4 ? "Anything else you’d like to share?" : "Additional improvement suggestions"}
          </label>
          <textarea
            id="reader_feedback"
            required={selectedReasons.length === 0}
            minLength={selectedReasons.length === 0 ? 3 : undefined}
            maxLength={2000}
            rows={5}
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3"
            placeholder={
              rating >= 4
                ? "Tell us what made the experience enjoyable..."
                : "Tell us what we could do better..."
            }
          />
          <p className="mt-2 text-xs text-slate-500">
            Select at least one checkbox or add a comment.
          </p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Submitting..." : "Submit feedback"}
        </button>

        {message && (
          <p
            role={success ? "status" : "alert"}
            className={success ? "text-green-700" : "text-red-700"}
          >
            {message}
          </p>
        )}
      </form>
    </section>
  );
}
