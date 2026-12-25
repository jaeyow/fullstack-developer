# New fullstackdeveloper.tips: approved design

Approved by the owner on 2026-12-25. The same blog, modernised: Jekyll (Minimal Mistakes) becomes Next.js.

## Foundation
- Next.js (App Router) with TypeScript and Tailwind, hosted on Vercel. All pages generated at build time; no database.
- Posts stay as plain Markdown files in the repo. Pushing to GitHub publishes them.
- All work happens on the `nextjs` branch. `master` and the live GitHub Pages site stay untouched until launch.

## Homepage
- The "Post map" design in the mockup (`docs/homepage-mockup.html`), whole-page version: deep green, soft muted graph behind everything, latest posts and topics below. The mockup's other two designs and its bottom control bar are not part of the site.
- One dot per published post, grouped by topic, generated from the posts. Each post has a `topic` in its front matter; the six starting groups and their members are in the mockup.
- Dots react to mouse and touch. Tapping a dot or its title label opens the article. The label holds still while pointed at. Dots stop being tappable once the reader scrolls to the post list.
- Still for visitors with reduced motion. Dots are keyboard-accessible links. Labels do not cover the intro text, on phones too. The effect does not delay the page's text.

## Articles
- Calm reading layout, no moving background, light or dark following the device.
- Table of contents, highlighted code with a copy button, reading time, cover image, tags, related posts, Giscus comments.

## Other pages
- ML Projects as cards, Masters coursework as is, About (replaces Resume; `/jose-reyes-resume/` redirects to it; uses the current bio and links), tags, posts by year, in-browser search, RSS at `/feed.xml`, 404.

## Content move
- All 39 published posts move; the 4 unpublished Elasticsearch posts stay as hidden drafts; sample templates are dropped.
- Jekyll/kramdown/Liquid-only syntax is converted, the `localhost:4000` link on ML Projects is fixed, images are optimised.
- Every path in the old sitemap loads or redirects. Existing `canonical_url` values are kept.
- Removed: AdSense script and `ads.txt`, Disqus, Google Analytics. Added: Vercel Web Analytics.

## Launch
- The domain moves to Vercel before anything merges to `master`, since GitHub Pages may publish from `master`. The old version stays on its own branch as a fallback.
- No newsletter, CMS or ads.
