
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import ArticleList, { type ArticleItem } from "./ArticleList";
import FeedbackForm from "./articles/[slug]/FeedbackForm";

export default async function Home() {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("openpage_articles")
    .select(
      "id, title, slug, description, category, cover_image_url, published_at, created_at"
    )
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Could not load OpenPage articles:", error.message);
  }

  const articles: ArticleItem[] = (data ?? []).map((article) => ({
    id: article.id,
    title: article.title,
    slug: article.slug,
    description: article.description ?? "",
    category: article.category,
    cover_image_url: article.cover_image_url,
    date: article.published_at ?? article.created_at,
  }));

  return (
    <main className="min-h-screen bg-[#faf9f6] text-[#202020]">
      {/* Header */}
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-2xl font-black tracking-tight">
            OpenPage<span className="text-orange-600">.</span>
          </Link>

          <nav className="flex items-center gap-6 text-sm font-medium">
            <a href="#articles" className="hover:text-orange-600">
              Articles
            </a>

            <a
              href="#about"
              className="hidden hover:text-orange-600 sm:block"
            >
              About
            </a>

            <Link
              href="/write"
              className="rounded-full bg-[#202020] px-4 py-2 text-white transition hover:bg-orange-700"
            >
              Write an article
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pb-16 pt-20 md:pb-24 md:pt-28">
        <p className="mb-5 text-sm font-bold uppercase tracking-[0.2em] text-orange-700">
          Ideas · Technology · Projects
        </p>

        <h1 className="max-w-3xl text-5xl font-black leading-tight tracking-tight md:text-7xl">
          Every project has a story.
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-8 text-gray-600">
          Explore projects, discover technology, and read the stories behind
          the ideas people build.
        </p>

        <a
          href="#articles"
          className="mt-8 inline-block rounded-full bg-[#202020] px-7 py-3.5 font-semibold text-white transition hover:bg-orange-700"
        >
          Explore articles →
        </a>
      </section>

      {/* Published Articles */}
      <ArticleList articles={articles} />

      {/* About OpenPage */}
      <section id="about" className="border-t border-black/10 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <h2 className="text-2xl font-bold">About OpenPage</h2>

          <p className="mt-3 max-w-2xl leading-7 text-gray-600">
            OpenPage is a publishing platform for sharing projects, technical
            knowledge and ideas. This is where every new story begins.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-14">
        <FeedbackForm />
      </section>

      {/* ColdStar OTT Promotional Section */}
      <section className="bg-white px-6 py-12 md:py-16">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[#202020] text-white shadow-xl">
          <div className="relative px-7 py-12 md:px-14 md:py-16">
            {/* Decorative background */}
            <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-orange-600/20 blur-3xl" />

            <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-red-600/10 blur-3xl" />

            <div className="relative max-w-3xl">
              <p className="mb-5 text-xs font-bold uppercase tracking-[0.25em] text-orange-400 md:text-sm">
                Discover More · Our Entertainment Platform
              </p>

              <h2 className="text-3xl font-black leading-tight tracking-tight md:text-5xl">
                Stories are just the beginning.
              </h2>

              <p className="mt-5 max-w-2xl text-base leading-7 text-gray-300 md:text-lg md:leading-8">
                Enjoyed exploring OpenPage? Take a break from reading and
                discover ColdStar OTT, your destination for movies and
                entertainment.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="https://cold-start-ott.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-7 py-3.5 font-bold text-white transition hover:-translate-y-0.5 hover:bg-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-2 focus:ring-offset-[#202020]"
                >
                  Explore ColdStar OTT
                  <span aria-hidden="true">→</span>
                </a>

                <span className="text-sm text-gray-400">
                  Discover entertainment. Experience more.
                </span>
              </div>

              <p className="mt-8 text-xs font-medium tracking-widest text-gray-500">
                OPENPAGE × COLDSTAR OTT
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#202020] px-6 py-6 text-center text-sm text-gray-300">
        <p>© 2026 OpenPage. Ideas deserve to be shared.</p>
      </footer>
    </main>
  );
}
