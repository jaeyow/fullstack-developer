import type { MetadataRoute } from "next";
import { pages, posts } from "@/lib/content";
import { site } from "@/lib/site";

// Every page of the site, newest work first. Drafts are not in posts, so they
// never appear here. The search page is a tool, not content, and stays out.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site.url}/`, lastModified: new Date(posts[0].date) },
    ...posts.map((post) => ({
      url: `${site.url}/${post.slug}/`,
      lastModified: new Date(post.modified),
    })),
    ...pages.map((page) => ({ url: `${site.url}/${page.slug}/` })),
    { url: `${site.url}/tags/` },
    { url: `${site.url}/year-archive/` },
    { url: `${site.url}/about/` },
  ];
}