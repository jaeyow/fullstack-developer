// Tests the built site (run `next build` first). It starts the site, visits every page and fails when
// - an internal link, anchor or image does not work,
// - an article of the old site is not served at its old address, or an old image is gone,
// - a draft can be reached,
// - Jekyll or Markdown syntax shows up as text.
// Old addresses other than articles that are not served yet are only listed.
import { spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import { parse } from "parse5";

const SITE = "https://fullstackdeveloper.tips";
// The old addresses that are not articles.
const NOT_AN_ARTICLE =
  /^\/(|page\d+\/|tags\/|year-archive\/|jose-reyes-resume\/|machine-learning-projects\/|master-of-data-science-coursework\/)$/;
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
  const { missingPages, counts } = await check();
  console.log(
    `Checked ${counts.pages} pages, ${counts.links} links and images, ${counts.images} old image addresses.`,
  );
  if (missingPages.length) {
    console.log(`\nOld addresses not served yet (${missingPages.length}):`);
    for (const path of missingPages) console.log(`  ${path}`);
  }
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

  for (const path of articles) if (!pages.has(path)) problems.push(`Article not served: ${path}`);

  const missingPages = [];
  await each(legacy, async (path) => {
    if (pages.has(path) || (await status(path))) return;
    if (NOT_AN_ARTICLE.test(path)) missingPages.push(path);
    else problems.push(`Old article address not served: ${path}`);
  });

  const images = lines("migration/legacy-images.txt");
  await each(images, async (path) => {
    if (!(await status(encodeURI(path)))) problems.push(`Old image address not served: ${path}`);
  });

  await each(drafts, async (path) => {
    if ((await get(path)).status !== 404) problems.push(`Draft is served: ${path}`);
  });

  return {
    missingPages: missingPages.sort(),
    counts: { pages: pages.size, links: uses.size, images: images.length },
  };
}

/** Reads one page: what it links to, its anchors, and text that looks like raw markup. */
async function visit(path) {
  const response = await get(path);
  if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) {
    await response.body?.cancel();
    return null;
  }
  const page = { targets: new Set(), ids: new Set(), raw: [] };
  const base = new URL(path, origin);
  const add = (value) => {
    if (!value) return;
    let url = new URL(value, base);
    if (url.origin === SITE) url = new URL(url.pathname + url.search + url.hash, origin);
    if (url.origin !== origin) return;
    // An optimised image works when the image it is made from does.
    if (url.pathname.startsWith("/_next/image")) url = new URL(url.searchParams.get("url"), origin);
    page.targets.add(url.pathname + url.hash);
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
    if (node.nodeName === "a") add(attr.href);
    if (node.nodeName === "link" && attr.rel !== "canonical") add(attr.href);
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
