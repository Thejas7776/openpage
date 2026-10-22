export function getOpenPageVisitorId() {
  let visitorId = localStorage.getItem("openpage_visitor_id");

  if (!visitorId) {
    visitorId = crypto.randomUUID();
    localStorage.setItem("openpage_visitor_id", visitorId);
  }

  return visitorId;
}

export function trackArticleClick(articleId: string) {
  try {
    const request = fetch("/api/clicks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        article_id: articleId,
        visitor_id: getOpenPageVisitorId(),
        event_name: "article_open",
        target: "article",
      }),
      keepalive: true,
    });

    void request.catch((error: unknown) => {
      console.error("Could not record article click:", error);
    });
  } catch (error) {
    console.error("Could not start article click tracking:", error);
  }
}
