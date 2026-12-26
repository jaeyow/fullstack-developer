import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Comments } from "@/components/comments";
import { Masthead } from "@/components/masthead";
import { PostCard } from "@/components/post-card";
import { Toc } from "@/components/toc";
import { formatDate } from "@/lib/dates";
import {
  pages,
  posts,
  relatedPosts,
  tagSlug,
  type Page,
  type Post,
} from "@/lib/content";
import { imageInfo } from "@/lib/images";
import { renderInline, renderMarkdown } from "@/lib/markdown";

// Every address is known at build time; anything else is a 404.
export const dynamicParams = false;

// Pages with a route of their own under app/ are served there, not here.
// Remove an entry when its dedicated route goes away.
const DEDICATED_PAGES: Record<string, true> = {
  "machine-learning-projects": true,
};

export function generateStaticParams() {
  return [...posts, ...pages.filter((page) => !DEDICATED_PAGES[page.slug])].map(({ slug }) => ({
    slug,
  }));
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = posts.find((entry) => entry.slug === slug);
  const canonical = post?.canonicalUrl ?? `/${slug}/`;
  if (!post) {
    const page = pages.find((entry) => entry.slug === slug);
    return { title: page?.title, alternates: { canonical } };
  }
  const shareImage = post.shareImage ?? post.cover;
  const { width, height } = await imageInfo(shareImage);
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      url: `/${slug}/`,
      publishedTime: post.date,
      modifiedTime: post.modified,
      tags: post.tags,
      images: [{ url: shareImage, width, height, alt: post.title }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function SlugPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const post = posts.find((entry) => entry.slug === slug);
  if (post) return <Article post={post} />;
  const page = pages.find((entry) => entry.slug === slug);
  if (page) return <PlainPage page={page} />;
  notFound();
}

async function Article({ post }: { post: Post }) {
  const { content, toc } = await renderMarkdown(post.body);
  const cover = await imageInfo(post.cover);
  const related = relatedPosts(post);

  return (
    <>
      <article>
        <Masthead title={post.title}>
          <p className="max-w-[60ch] text-lg text-soft">{post.excerpt}</p>
          <p className="flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-soft">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span>{post.readingMinutes} min read</span>
            <span>{post.topic}</span>
          </p>
        </Masthead>
        <div className="cover-band">
          <div className="wrap">
            <Image
              src={post.cover}
              alt=""
              {...cover}
              preload
              sizes="(min-width: 1360px) 1224px, 92vw"
              className="aspect-[16/9] w-full rounded-[18px] object-cover sm:aspect-[5/2]"
            />
            {post.caption && (
              <p className="mt-3 text-center text-[13px] text-soft">
                {await renderInline(post.caption)}
              </p>
            )}
          </div>
        </div>
        <div className="reading">
          <Toc entries={toc} />
          <div>
            <div className="prose">{content}</div>
            <ul aria-label="Tags" className="mt-12 flex flex-wrap gap-2.5">
              {post.tags.map((tag) => (
                <li key={tag}>
                  <Link
                    href={`/tags/#${tagSlug(tag)}`}
                    className="inline-block rounded-full bg-card px-4 py-1.5 text-[15px] hover:bg-card-hover"
                  >
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </article>
      {related.length > 0 && (
        <section className="wrap pb-16">
          <h2 className="mb-5.5 font-head text-[clamp(26px,3vw,34px)] font-semibold tracking-[-0.02em]">
            Related posts
          </h2>
          <div className="card-grid">
            {related.map((entry) => (
              <PostCard key={entry.slug} post={entry} />
            ))}
          </div>
        </section>
      )}
      <Comments />
    </>
  );
}

async function PlainPage({ page }: { page: Page }) {
  const { content, toc } = await renderMarkdown(page.body);
  return (
    <>
      <Masthead title={page.title} />
      <div className="reading">
        <Toc entries={toc} />
        <div className="prose">{content}</div>
      </div>
    </>
  );
}
