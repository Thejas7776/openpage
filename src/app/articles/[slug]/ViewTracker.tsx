
"use client";

import { useEffect, useRef } from "react";
import {
  getOpenPageVisitorId,
  trackArticleClick,
} from "@/lib/openpage-analytics";

type ViewTrackerProps = {
  articleId: string;
};

export default function ViewTracker({ articleId }: ViewTrackerProps) {
  const trackedArticleId = useRef<string | null>(null);

  useEffect(() => {
    if (trackedArticleId.current === articleId) {
      return;
    }
    trackedArticleId.current = articleId;

    const currentVisitorId = getOpenPageVisitorId();
    trackArticleClick(articleId);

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
