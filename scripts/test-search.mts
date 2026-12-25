// Tests the browser search against the real content: it finds known posts, and
// no draft ever enters the index. Run with `npm run test`; Node strips the types.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { buildSearchIndex, searchDocs } from "../lib/search.ts";

function readPosts(folder: string) {
  return fs
    .readdirSync(folder)
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const { data, content } = matter(fs.readFileSync(path.join(folder, file), "utf8"));
      const slug = /^\d{4}-\d{2}-\d{2}-(.+)\.md$/.exec(file)?.[1];
      assert.ok(slug, `${folder}/${file} is not named YYYY-MM-DD-the-address.md`);
      return {
        slug,
        title: String(data.title),
        excerpt: String(data.excerpt ?? ""),
        date: data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date),
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        topic: String(data.topic ?? ""),
        body: content,
      };
    });
}

const index = buildSearchIndex(readPosts("content/posts"));
const drafts = readPosts("content/drafts");

// No draft is in the index, under its address or its title.
assert.ok(drafts.length > 0, "expected drafts to exist");
for (const draft of drafts) {
  assert.ok(
    !index.some((doc) => doc.slug === draft.slug),
    `draft ${draft.slug} is in the search index`,
  );
  assert.ok(
    !index.some((doc) => doc.title === draft.title),
    `draft "${draft.title}" is in the search index`,
  );
}

// Search finds a known post: by a word in its title, and by a phrase that only
// its body holds.
const known = index.find((doc) => doc.slug === "so-how-do-you-start-with-dynamodb");
assert.ok(known, "the known post is not in the index");
assert.ok(
  searchDocs(index, "dynamodb").some((doc) => doc.slug === known.slug),
  "search misses the known post",
);
assert.ok(
  searchDocs(index, "single table per application").some((doc) => doc.slug === known.slug),
  "search misses the known post by body text",
);

// The best match for a whole title comes first.
const post = readPosts("content/posts").find((entry) => entry.slug === "serverless-image-handler");
assert.ok(post, "serverless-image-handler is not in content/posts");
assert.equal(searchDocs(index, post.title)[0]?.slug, post.slug);

// Every match comes back, not a silent cut: a common word matches more than
// the twelve results the search used to stop at.
const common = searchDocs(index, "aws");
assert.ok(common.length > 12, `expected more than 12 matches for "aws", got ${common.length}`);

// Quotation marks are not letters: a phrase copied with them still matches.
assert.deepEqual(searchDocs(index, '"aws"'), common);
assert.deepEqual(searchDocs(index, "“aws”"), common);

// An empty query and a word that is nowhere match nothing.
assert.deepEqual(searchDocs(index, ""), []);
assert.deepEqual(searchDocs(index, "zzz-no-such-word-zzz"), []);

console.log(`Search test passed: ${index.length} posts indexed, ${drafts.length} drafts kept out.`);