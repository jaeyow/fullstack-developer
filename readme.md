# Fullstack Developer Tips

The source of [fullstackdeveloper.tips](https://fullstackdeveloper.tips): a statically generated
Next.js site for Vercel. The approved design is in [docs/design.md](docs/design.md), and how to go
live, or back, in [docs/launch.md](docs/launch.md).

## Run it

You need Node.js 22 or newer.

```sh
npm ci          # once, and after package.json changes
npm run dev     # http://localhost:3000
npm run check   # types, lint, search, build, then every link, image and old address
npm run test:browser  # the homepage and search in Chrome, at phone, tablet and desktop sizes
```

The browser tests need Google Chrome on the computer and take a few minutes.

## Write a post

1. Add `content/posts/YYYY-MM-DD-the-address.md`. It is served at `/the-address/`.
2. Start it with the settings below, then write the text in Markdown. Use `##` for headings; they
   make the table of contents.
3. Look at it with `npm run dev`, then run `npm run check`.
4. Commit and push. Vercel publishes what is on its production branch: `nextjs` until the launch is
   finished, `master` after that. Other branches get a preview.

```yaml
---
title: "The title"
excerpt: "One or two sentences for the lists and for search engines."
date: 2026-01-31
modified: 2026-02-01 # optional
tags: ["AWS", "Serverless"]
topic: AWS # one of the topics in lib/site.ts
cover: /images/my-post/cover.jpg
caption: "Photo credit: [**Unsplash**](https://unsplash.com)" # optional, shown under the cover
share_image: /images/my-post/share.png # optional, the picture LinkedIn shows; 1200 x 630, not animated
canonical_url: https://example.com/original/ # optional, when it was published elsewhere first
---
```

The post also becomes a dot on the homepage's map, in the group of its `topic`.

Images go in `public/images/`; write their address as `/images/...`. Scale them down to about
1800 pixels wide first. Do not use commas in their names. Describe each one for readers who cannot
see it: `![What the picture shows](/images/my-post/picture.png)`.

Files in `content/drafts/` never appear on the site. To publish one, move it to `content/posts/` and
replace `draft: true` with a `topic`.

## Settings

`lib/settings.ts` holds the settings the owner fills in. Comments stay hidden until the Giscus
values are there; the file says how to get them. The search index (`/search-index.json`),
`/feed.xml`, `/sitemap.xml` and `/robots.txt` are built from the posts at build time, so there is
nothing to keep in step.
