---
# Keeps the old Jekyll site from publishing this file as a page.
published: false
---

# Legacy URLs

`legacy-urls.txt` lists the path of every URL in the sitemap of the old Jekyll
site, one per line, sorted, without duplicates. The new Next.js site must serve
every one of these paths.

To make it again, while the old site is still live, run from the repo root:

```sh
curl -sSf https://fullstackdeveloper.tips/sitemap.xml |
  grep -o '<loc>[^<]*</loc>' |
  sed -E 's#</?loc>##g; s#^https?://[^/]+##; s#^$#/#' |
  LC_ALL=C sort -u > migration/legacy-urls.txt
```
