// Tests the built site (run `next build` first). It starts the site, visits every page and fails when
// - an internal link, anchor or image does not work,
// - an old address is neither served nor redirected, or an old image is gone,
// - a draft can be reached, or leaks into the feed, sitemap, search index or tags page,
// - the feed, sitemap or robots is missing or malformed,
// - Jekyll or Markdown syntax shows up as text.
import { spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import matter from "gray-matter";
import { parse } from "parse5";

const SITE = "https://fullstackdeveloper.tips";
const RAW_FIGURE = /<\/?fig(ure|caption)/; // never a code sample here, so it is a parsing accident
const RAW_MARKUP = /\{:|\{%|\{\{|\]\(|```|\*\*|&[a-z]+;|<\/?[a-z]+>/;

const lines = (file) => readFileSync(file, "utf8").split("\n").filter(Boolean);
const slugs = (folder) =>
  readdirSync(folder)
    .filter((file) => file.endsWith(".md"))
    .map((file) => file.slice(11, -3));

const problems = [];
const port = await freePort();
const origin = `http://localhost:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", port], {
  stdio: ["ignore", "ignore", "inherit"],
});

try {
  await ready();
  const { counts } = await check();
  console.log(
    `Checked ${counts.pages} pages, ${counts.links} links and images, ${counts.images} old image addresses.`,
  );
} finally {
  server.kill();
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exitCode = 1;
} else {
  console.log("\nThe site is fine.");
}

async function check() {
  const legacy = lines("migration/legacy-urls.txt");
  const articles = slugs("content/posts").map((slug) => `/${slug}/`);
  const drafts = slugs("content/drafts").map((slug) => `/${slug}/`);

  // Visit every page that can be reached, and the articles even if nothing links to them.
  const pages = new Map();
  const uses = new Map(); // address -> the pages that use it
  let queue = [...new Set(["/", ...articles])];
  const seen = new Set(queue);
  while (queue.length) {
    const found = new Set();
    await each(queue, async (path) => {
      const page = await visit(path);
      if (!page) return;
      pages.set(path, page);
      for (const target of page.targets) {
        const list = uses.get(target) ?? [];
        uses.set(target, [...list, path]);
        const { pathname } = new URL(target, origin);
        if (!seen.has(pathname)) found.add(pathname);
      }
    });
    queue = [...found];
    for (const path of queue) seen.add(path);
  }

  // visit() leaves out what is not a page, so ask for the rest once.
  const works = new Map();
  const status = (path) => {
    if (!works.has(path)) works.set(path, get(path).then((response) => response.ok));
    return works.get(path);
  };
  await each([...uses], async ([target, from]) => {
    const { pathname, hash } = new URL(target, origin);
    const where = `${target} (on ${from.slice(0, 3).join(", ")})`;
    const page = pages.get(pathname);
    if (!page && !(await status(pathname))) problems.push(`Dead link or image: ${where}`);
    else if (page && hash && !page.ids.has(decodeURIComponent(hash.slice(1))))
      problems.push(`No such place on the page: ${where}`);
  });

  for (const [path, page] of pages) {
    for (const text of page.raw) problems.push(`Raw markup on ${path}: ${text}`);
  }

  // Every page advertises the feed in its head and in its footer, as the old
  // site did. Either one alone is not enough: a head link that went missing, or
  // a footer link that did, must fail the check.
  for (const [path, page] of pages) {
    if (!page.head.has("/feed.xml")) {
      problems.push(`Page does not advertise the feed in its head: ${path}`);
    }
    if (!page.anchors.has("/feed.xml")) {
      problems.push(`Page does not advertise the feed in its footer: ${path}`);
    }
  }

  for (const path of articles) if (!pages.has(path)) problems.push(`Article not served: ${path}`);

  // Every old address is served or redirected; none may be missing.
  await each(legacy, async (address) => {
    if (pages.has(address) || (await status(address))) return;
    problems.push(`Old address not served or redirected: ${address}`);
  });

  const images = lines("migration/legacy-images.txt");
  await each(images, async (address) => {
    // Some browsers and sites write a comma as it is, others as %2C.
    for (const written of new Set([encodeURI(address), encodeURI(address).replaceAll(",", "%2C")])) {
      if (!(await status(written))) problems.push(`Old image address not served: ${written}`);
    }
  });

  await each(drafts, async (address) => {
    if ((await get(address)).status !== 404) problems.push(`Draft is served: ${address}`);
  });

  await checkDiscoverability();

  return {
    counts: { pages: pages.size, links: uses.size, images: images.length },
  };
}

// The feed, the sitemap, robots.txt and the search index: served, well formed,
// and free of drafts.
async function checkDiscoverability() {
  const published = slugs("content/posts");
  const drafts = slugs("content/drafts");
  const titles = draftTitles();

  const feed = await get("/feed.xml");
  if (!feed.ok) {
    problems.push(`Feed not served: /feed.xml (${feed.status})`);
  } else {
    const type = feed.headers.get("content-type") ?? "";
    if (!type.includes("xml")) problems.push(`Feed content type is "${type}", expected XML`);
    const xml = await feed.text();
    try {
      assertWellFormed(xml);
      assertRss(xml);
    } catch (why) {
      problems.push(`Feed is not valid: ${why}`);
    }
    const links = new Set([...xml.matchAll(/<link>([^<]+)<\/link>/g)].map((match) => match[1]));
    for (const slug of published) {
      if (!links.has(`${SITE}/${slug}/`)) problems.push(`Post not in feed: ${slug}`);
    }
    for (const slug of drafts) {
      if (links.has(`${SITE}/${slug}/`)) problems.push(`Draft in feed: ${slug}`);
    }
  }

  const sitemap = await get("/sitemap.xml");
  if (!sitemap.ok) {
    problems.push(`Sitemap not served: /sitemap.xml (${sitemap.status})`);
  } else {
    const xml = await sitemap.text();
    try {
      assertWellFormed(xml);
    } catch (why) {
      problems.push(`Sitemap is not well-formed: ${why}`);
    }
    const locs = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]));
    for (const slug of published) {
      if (!locs.has(`${SITE}/${slug}/`)) problems.push(`Post not in sitemap: ${slug}`);
    }
    for (const slug of drafts) {
      if (locs.has(`${SITE}/${slug}/`)) problems.push(`Draft in sitemap: ${slug}`);
    }
    for (const address of [
      "/",
      "/tags/",
      "/year-archive/",
      "/about/",
      "/machine-learning-projects/",
      "/master-of-data-science-coursework/",
    ]) {
      if (!locs.has(`${SITE}${address}`)) problems.push(`Page not in sitemap: ${address}`);
    }
  }

  const robots = await get("/robots.txt");
  if (!robots.ok) {
    problems.push(`robots.txt not served: ${robots.status}`);
  } else if (!(await robots.text()).includes(`${SITE}/sitemap.xml`)) {
    problems.push("robots.txt does not point at the sitemap");
  }

  const index = await get("/search-index.json");
  if (!index.ok) {
    problems.push(`Search index not served: /search-index.json (${index.status})`);
  } else {
    let docs;
    try {
      docs = await index.json();
    } catch {
      problems.push("Search index is not valid JSON");
    }
    if (Array.isArray(docs)) {
      const bySlug = new Map(docs.map((doc) => [doc.slug, doc]));
      for (const slug of published) {
        if (!bySlug.has(slug)) problems.push(`Post missing from search index: ${slug}`);
      }
      for (const slug of drafts) {
        if (bySlug.has(slug)) problems.push(`Draft in search index: ${slug}`);
      }
      for (const title of titles) {
        if (docs.some((doc) => doc.title === title)) {
          problems.push(`Draft title in search index: ${title}`);
        }
      }
      const known = bySlug.get("so-how-do-you-start-with-dynamodb");
      if (!known) problems.push("Known post missing from search index");
      else if (typeof known.text !== "string" || known.text.length < 200) {
        problems.push("Search index holds no body text for a known post");
      }
    }
  }

  const tags = await get("/tags/");
  const tagsHtml = await tags.text();
  for (const title of titles) {
    if (tagsHtml.includes(title)) problems.push(`Draft title on /tags/: ${title}`);
  }
}

function draftTitles() {
  return readdirSync("content/drafts")
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const { data } = matter(readFileSync(`content/drafts/${file}`, "utf8"));
      return String(data.title ?? "");
    })
    .filter(Boolean);
}

/** Fails when the XML is not well formed: unbalanced tags, a bare &, or a stray <. */
function assertWellFormed(xml) {
  const stack = [];
  for (const token of xml.match(/<[^>]*>|[^<]+/g) ?? []) {
    if (!token.startsWith("<")) {
      if (/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/.test(token)) {
        throw new Error("a bare & in text");
      }
      continue;
    }
    if (token.startsWith("<?") || token.startsWith("<!")) continue; // declaration or comment
    const name = /^<\/?([^\s/>]+)/.exec(token)?.[1];
    if (!name) throw new Error(`a tag with no name: ${token.slice(0, 40)}`);
    if (token.endsWith("/>")) continue;
    if (token.startsWith("</")) {
      const open = stack.pop();
      if (open !== name) throw new Error(`</${name}> does not close <${open}>`);
    } else {
      stack.push(name);
    }
  }
  if (stack.length) throw new Error(`unclosed ${stack.map((name) => `<${name}>`).join(", ")}`);
}

/** Fails when the feed is not a usable RSS 2.0 feed. */
function assertRss(xml) {
  if (!/<rss\b[^>]*version="2\.0"/.test(xml)) throw new Error("not RSS 2.0");
  const channel = /<channel>[\s\S]*<\/channel>/.exec(xml)?.[0];
  if (!channel) throw new Error("no channel");
  // A tag may carry attributes, as the guid does.
  const has = (text, tag) => new RegExp(`<${tag}[\\s>]`).test(text);
  for (const tag of ["title", "link", "description", "lastBuildDate"]) {
    if (!has(channel, tag)) throw new Error(`channel has no <${tag}>`);
  }
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  if (items.length === 0) throw new Error("no items");
  for (const [position, item] of items.entries()) {
    for (const tag of ["title", "link", "guid", "description"]) {
      if (!has(item, tag)) throw new Error(`item ${position + 1} has no <${tag}>`);
    }
    const pubDate = /<pubDate>([^<]+)<\/pubDate>/.exec(item)?.[1];
    if (!pubDate || Number.isNaN(Date.parse(pubDate))) {
      throw new Error(`item ${position + 1} has no valid pubDate`);
    }
  }
}

/** Reads one page: what it links to, where it advertises the feed, and text that looks like raw markup. */
async function visit(path) {
  const response = await get(path);
  if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) {
    await response.body?.cancel();
    return null;
  }
  // targets is everything the page points at; head and anchors keep the two
  // places a page can advertise the feed, so the guard can tell them apart.
  const page = { targets: new Set(), ids: new Set(), raw: [], head: new Set(), anchors: new Set() };
  const base = new URL(path, origin);
  const add = (value) => {
    if (!value) return null;
    let url = new URL(value, base);
    if (url.origin === SITE) url = new URL(url.pathname + url.search + url.hash, origin);
    if (url.origin !== origin) return null;
    // An optimised image works when the image it is made from does.
    if (url.pathname.startsWith("/_next/image")) url = new URL(url.searchParams.get("url"), origin);
    const target = url.pathname + url.hash;
    page.targets.add(target);
    return target;
  };
  walk(parse(await response.text()), false);
  return page;

  function walk(node, code) {
    if (node.nodeName === "#text") {
      if (RAW_FIGURE.test(node.value) || (!code && RAW_MARKUP.test(node.value))) page.raw.push(node.value.trim().slice(0, 100));
      return;
    }
    if (node.nodeName === "script" || node.nodeName === "style") return;
    const attr = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
    if (attr.id) page.ids.add(attr.id);
    if (node.nodeName === "a") {
      const target = add(attr.href);
      if (target) page.anchors.add(target);
    }
    if (node.nodeName === "link" && attr.rel !== "canonical") {
      const target = add(attr.href);
      if (target) page.head.add(target);
    }
    if (node.nodeName === "meta" && attr.property === "og:image") add(attr.content);
    if (["img", "source", "video", "iframe"].includes(node.nodeName)) add(attr.src);
    for (const source of attr.srcset?.split(/,\s+/) ?? []) add(source.split(" ")[0]);
    const inCode = code || node.nodeName === "code" || node.nodeName === "pre";
    for (const child of node.childNodes ?? []) walk(child, inCode);
  }
}

function get(path) {
  return fetch(origin + path);
}

async function each(items, work) {
  const rest = [...items];
  await Promise.all(
    Array.from({ length: 16 }, async () => {
      while (rest.length) await work(rest.shift());
    }),
  );
}

function freePort() {
  return new Promise((resolve) => {
    const probe = createServer().listen(0, () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

async function ready() {
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) break;
    try {
      await get("/");
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  throw new Error("The built site did not start. Run `npm run build` first.");
}
