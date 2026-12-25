"use client";

import { useEffect, useRef } from "react";
import { giscus } from "@/lib/settings";

const ATTRIBUTES: Record<string, string> = {
  "data-repo": giscus.repo,
  "data-repo-id": giscus.repoId,
  "data-category": giscus.category,
  "data-category-id": giscus.categoryId,
  "data-mapping": "pathname",
  "data-strict": "0",
  "data-reactions-enabled": "1",
  "data-emit-metadata": "0",
  // The site follows the device, so the comments do too.
  "data-theme": "preferred_color_scheme",
  "data-lang": "en",
  "data-loading": "lazy",
};

/**
 * Giscus comments for an article. The script is fetched only when the reader
 * scrolls near the section. Until lib/settings.ts is filled in, the section
 * stays hidden and nothing is loaded at all.
 */
export function Comments() {
  const box = useRef<HTMLDivElement>(null);
  const enabled = Boolean(giscus.repo && giscus.repoId && giscus.categoryId);

  useEffect(() => {
    if (!enabled) return;
    const node = box.current;
    if (!node) return;
    let loaded = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (loaded || !entries.some((entry) => entry.isIntersecting)) return;
        loaded = true;
        observer.disconnect();
        const script = document.createElement("script");
        script.src = "https://giscus.app/client.js";
        script.async = true;
        script.crossOrigin = "anonymous";
        for (const [name, value] of Object.entries(ATTRIBUTES)) {
          script.setAttribute(name, value);
        }
        // Giscus puts its iframe right after this script, inside the box.
        node.append(script);
      },
      { rootMargin: "500px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled]);

  if (!enabled) return null;
  return (
    <section className="wrap pb-16" aria-label="Comments">
      <div ref={box} />
    </section>
  );
}