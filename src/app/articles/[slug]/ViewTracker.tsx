
"use client";

import { useEffect } from "react";

type ViewTrackerProps = {
  articleId: string;
};

export default function ViewTracker({ articleId }: ViewTrackerProps) {
  useEffect(() => {
    let visitorId = localStorage.getItem("openpage_visitor_id");

    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem("openpage_visitor_id", visitorId);
    }

    const currentVisitorId = visitorId;

    async function recordView() {
      try {
        await fetch("/api/views", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            article_id: articleId,
            visitor_id: currentVisitorId,
          }),
        });
      } catch (error) {
        console.error("Could not record article view:", error);
      }
    }

    void recordView();
  }, [articleId]);

  return null;
}
