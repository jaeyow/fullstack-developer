import type { Metadata } from "next";
import { PostCard } from "@/components/post-card";
import { posts } from "@/lib/content";
import { site } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Temporary: the post map from docs/homepage-mockup.html replaces this page.
export default function Home() {
  return (
    <div className="deep">
      <div className="wrap grid gap-4.5 pt-12 pb-10 sm:pt-20">
        <h1 className="max-w-[10ch] font-head text-[clamp(42px,7.2vw,92px)] leading-[1.06] font-semibold tracking-[-0.03em]">
          {site.name}
        </h1>
        <p className="max-w-[38ch] text-lg text-soft">{site.description}</p>
      </div>
      <section className="wrap py-11">
        <h2 className="mb-5.5 font-head text-[clamp(28px,3.6vw,42px)] font-semibold tracking-[-0.02em]">
          All posts
        </h2>
        <div className="card-grid">
          {posts.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      </section>
    </div>
  );
}
