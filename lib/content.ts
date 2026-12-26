import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { topics, type Topic } from "./site";

// Only these two folders are ever read. content/drafts is deliberately not one of them.
const POSTS = path.join(process.cwd(), "content/posts");
const PAGES = path.join(process.cwd(), "content/pages");

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  /** YYYY-MM-DD */
  date: string;
  modified: string;
  tags: string[];
  topic: Topic;
  cover: string;
  /** Shown under the cover image, as the old site's `header.caption` was. Markdown. */
  caption?: string;
  /** The still picture shown when the post is shared; the cover when left out. */
  shareImage?: string;
  canonicalUrl?: string;
  body: string;
  readingMinutes: number;
};

export type Page = { slug: string; title: string; body: string };

function readFolder(folder: string) {
  return fs
    .readdirSync(folder)
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const { data, content } = matter(fs.readFileSync(path.join(folder, file), "utf8"));
      return { file, data, body: content };
    });
}

function day(value: unknown): string | undefined {
  return value instanceof Date ? value.toISOString().slice(0, 10) : undefined;
}

function loadPost({ file, data, body }: ReturnType<typeof readFolder>[number]): Post {
  const fail = (why: string): never => {
    throw new Error(`content/posts/${file}: ${why}`);
  };
  const name = /^\d{4}-\d{2}-\d{2}-([a-z0-9-]+)\.md$/.exec(file);
  if (!name) return fail("name it YYYY-MM-DD-the-address.md, in lower case and without spaces");
  if (data.draft) return fail("a draft belongs in content/drafts");
  for (const key of ["title", "excerpt", "cover"]) {
    if (typeof data[key] !== "string" || !data[key]) fail(`"${key}" is missing`);
  }
  if (!Array.isArray(data.tags)) fail('"tags" must be a list');
  if (!topics.includes(data.topic)) fail(`"topic" must be one of: ${topics.join(", ")}`);
  const date = day(data.date) ?? fail('"date" must look like 2023-08-22');

  return {
    slug: name[1],
    title: data.title,
    excerpt: data.excerpt,
    date,
    modified: day(data.modified) ?? date,
    tags: data.tags.map(String),
    topic: data.topic,
    cover: data.cover,
    caption: typeof data.caption === "string" ? data.caption : undefined,
    shareImage: typeof data.share_image === "string" ? data.share_image : undefined,
    canonicalUrl: data.canonical_url,
    body,
    readingMinutes: Math.max(1, Math.round(countWords(body) / 200)),
  };
}

function countWords(markdown: string) {
  return markdown
    .replace(/<[^>]+>/g, " ")
    .replace(/\]\([^)]*\)/g, " ")
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** Published posts, newest first. */
export const posts: Post[] = readFolder(POSTS)
  .map(loadPost)
  .sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug));

/** Standalone Markdown pages. */
export const pages: Page[] = readFolder(PAGES).map(({ file, data, body }) => ({
  slug: file.replace(/\.md$/, ""),
  title: data.title,
  body,
}));

const clash = pages.find((page) => posts.some((post) => post.slug === page.slug));
if (clash) throw new Error(`Two files share the address /${clash.slug}/`);

/** The anchor of a tag on /tags/, the same as on the old site. */
export function tagSlug(tag: string) {
  return tag
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

/** Every tag with its posts, most used first. Spellings that differ only in case are one tag. */
export function tagIndex() {
  const tags = new Map<string, { slug: string; name: string; posts: Post[] }>();
  for (const post of posts) {
    for (const name of post.tags) {
      const slug = tagSlug(name);
      const tag = tags.get(slug) ?? { slug, name, posts: [] };
      if (!tag.posts.includes(post)) tag.posts.push(post);
      tags.set(slug, tag);
    }
  }
  return [...tags.values()].sort(
    (a, b) => b.posts.length - a.posts.length || a.name.localeCompare(b.name),
  );
}

/** Posts that share the most tags, then the same topic, then the closest in time. */
export function relatedPosts(post: Post, count = 3) {
  const own = new Set(post.tags.map(tagSlug));
  const score = (other: Post) =>
    other.tags.filter((tag) => own.has(tagSlug(tag))).length * 2 +
    (other.topic === post.topic ? 1 : 0);
  const distance = (other: Post) => Math.abs(Date.parse(other.date) - Date.parse(post.date));
  return posts
    .filter((other) => other !== post && score(other) > 0)
    .sort((a, b) => score(b) - score(a) || distance(a) - distance(b))
    .slice(0, count);
}
