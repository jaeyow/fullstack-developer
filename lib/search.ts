// The search that runs in the reader's browser. The index is built at build
// time (app/search-index.json) and matched here, with no server involved.
//
// This file imports nothing, so scripts/test-search.ts can run it under Node
// exactly as the browser does.

/** What a post has to offer for the index. */
export type SearchablePost = {
  slug: string;
  title: string;
  excerpt: string;
  /** YYYY-MM-DD */
  date: string;
  tags: string[];
  topic: string;
  body: string;
};

/** One entry of the index the browser holds. */
export type SearchDoc = {
  slug: string;
  title: string;
  tags: string[];
  topic: string;
  /** YYYY-MM-DD */
  date: string;
  excerpt: string;
  /** The whole post as plain text. */
  text: string;
};

/** The index for the given posts, in the order they come (newest first). */
export function buildSearchIndex(posts: SearchablePost[]): SearchDoc[] {
  return posts.map(({ slug, title, excerpt, date, tags, topic, body }) => ({
    slug,
    title,
    tags,
    topic,
    date,
    excerpt,
    text: toPlainText(body),
  }));
}

/** Markdown to plain text: links keep their words, markup and code fences do not. */
export function toPlainText(markdown: string): string {
  return markdown
    .replace(/```[^\n]*\n/g, "") // an opening fence, with its language
    .replace(/```/g, " ") // a closing fence
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links keep their text
    .replace(/<[^>\n]*>/g, " ") // raw HTML, one line at a time
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Ranks the index for a query. Every word must match somewhere: a word in the
 * title counts most, then tags, then the excerpt, then the body. Ties go to the
 * newer post. An empty query matches nothing.
 *
 * Every match comes back, in order: the reader sees the whole result, never a
 * silent cut. Quotation marks are not letters, so a phrase copied with them
 * still matches.
 */
export function searchDocs(docs: SearchDoc[], query: string): SearchDoc[] {
  const words = query
    .replace(/["“”]/g, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return [];
  const hits: { doc: SearchDoc; score: number }[] = [];
  for (const doc of docs) {
    const title = doc.title.toLowerCase();
    const tags = doc.tags.join(" ").toLowerCase();
    const excerpt = doc.excerpt.toLowerCase();
    const text = doc.text.toLowerCase();
    let score = 0;
    let matched = true;
    for (const word of words) {
      let weight = 0;
      if (title.includes(word)) weight += 12;
      if (tags.includes(word)) weight += 8;
      if (excerpt.includes(word)) weight += 4;
      if (text.includes(word)) weight += 1;
      if (weight === 0) {
        matched = false;
        break;
      }
      score += weight;
    }
    if (matched) hits.push({ doc, score });
  }
  return hits
    .sort((a, b) => b.score - a.score || b.doc.date.localeCompare(a.doc.date))
    .map(({ doc }) => doc);
}