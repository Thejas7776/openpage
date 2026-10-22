
"use client";

import { useEffect } from "react";
import { getOpenPageVisitorId } from "@/lib/openpage-analytics";

type ViewTrackerProps = {
  articleId: string;
};

export default function ViewTracker({ articleId }: ViewTrackerProps) {
  useEffect(() => {
    const currentVisitorId = getOpenPageVisitorId();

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
