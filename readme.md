# Full Stack Developer Tips

The source of [fullstackdeveloper.tips](https://fullstackdeveloper.tips): a statically generated
Next.js site for Vercel. The approved design is in [docs/design.md](docs/design.md).

## Run it

```sh
npm install
npm run dev     # http://localhost:3000
npm run check   # types, lint, search, build, then every link, image and old address
npm run test:browser  # the homepage and search in Chrome, at phone, tablet and desktop sizes
```

## Write a post

Add `content/posts/YYYY-MM-DD-the-address.md`. It is served at `/the-address/`.

```yaml
---
title: "The title"
excerpt: "One or two sentences for the lists and for search engines."
date: 2026-01-31
modified: 2026-02-01 # optional
tags: ["AWS", "Serverless"]
topic: AWS # one of the topics in lib/site.ts
cover: /images/my-post/cover.jpg
canonical_url: https://example.com/original/ # optional, when it was published elsewhere first
---
```

The post also becomes a dot on the homepage's map, in the group of its `topic`.

Images go in `public/images/`; write their address as `/images/...`. Scale them down to about
1800 pixels wide first. Do not use commas in their names.

Files in `content/drafts/` never appear on the site. To publish one, move it to `content/posts/` and
replace `draft: true` with a `topic`.

## Settings

`lib/settings.ts` holds the settings the owner fills in. Comments stay hidden until the Giscus
values are there; the file says how to get them. The search index (`/search-index.json`),
`/feed.xml`, `/sitemap.xml` and `/robots.txt` are built from the posts at build time, so there is
nothing to keep in step.
