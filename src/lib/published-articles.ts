const publisherMarkerPrefix = "openpage_publisher_article:";

export function subscribeToPublishedArticleMarkers(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export function markArticleAsPublishedByCurrentVisitor(slug: string) {
  try {
    localStorage.setItem(`${publisherMarkerPrefix}${slug}`, "true");
  } catch (error) {
    console.error("Could not remember the published article:", error);
  }
}

export function wasArticlePublishedByCurrentVisitor(slug: string) {
  try {
    return localStorage.getItem(`${publisherMarkerPrefix}${slug}`) === "true";
  } catch (error) {
    console.error("Could not check article publisher:", error);
    return false;
  }
}
