import type { Metadata } from "next";
import Link from "next/link";
import { PostCard } from "@/components/post-card";
import { PostMap } from "@/components/post-map";
import { posts } from "@/lib/content";
import { site, topics } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const heading =
  "mb-[22px] font-head text-[clamp(28px,3.6vw,42px)] font-semibold tracking-[-0.02em] text-balance";

export default function Home() {
  return (
    <div className="deep isolate">
      <section
        data-map-hero
        className="wrap grid min-h-[72svh] content-center justify-items-start gap-[18px] py-8 max-[700px]:min-h-[78svh] max-[700px]:content-start"
      >
        <h1
          data-map-intro
          className="max-w-[10ch] font-head text-[clamp(42px,7.2vw,92px)] leading-[1.06] font-semibold tracking-[-0.03em] text-balance"
        >
          {site.name}
        </h1>
        <p data-map-intro className="max-w-[38ch] text-lg text-soft">
          {site.description}
        </p>
        <div data-map-intro className="flex items-center gap-3 text-[15px]">
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-link font-head font-semibold text-paper"
          >
            JR
          </span>
          <span>
            Jose Reyes, Sydney
            <br />
            AWS Community Builder
          </span>
        </div>
      </section>
      <PostMap posts={posts.map(({ slug, title, topic }) => ({ slug, title, topic }))} />
      <section id="latest" className="wrap py-11">
        <h2 className={heading}>Latest posts</h2>
        {/* Above the map's links, so a card never opens the article of a dot under it. */}
        <div data-map-end className="card-grid relative z-2">
          {posts.slice(0, 6).map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      </section>
      <section className="wrap py-11">
        <h2 className={heading}>Browse by topic</h2>
        <div className="relative z-2 flex flex-wrap gap-x-7 gap-y-2.5">
          {topics.map((topic) => (
            <details key={topic} name="topic" className="open:basis-full">
              <summary className="w-fit cursor-pointer list-none py-1 font-head text-[clamp(20px,2.6vw,30px)] font-medium hover:text-link [[open]>&]:text-link [&::-webkit-details-marker]:hidden">
                {topic}
              </summary>
              <ul className="grid gap-x-10 pt-2 pb-5 sm:grid-cols-2">
                {posts
                  .filter((post) => post.topic === topic)
                  .map((post) => (
                    <li key={post.slug}>
                      <Link
                        href={`/${post.slug}/`}
                        prefetch={false}
                        className="block py-2 text-soft hover:text-link"
                      >
                        {post.title}
                      </Link>
                    </li>
                  ))}
              </ul>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
