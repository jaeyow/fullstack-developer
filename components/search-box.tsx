"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { formatDate } from "@/lib/dates";
import { searchDocs, type SearchDoc } from "@/lib/search";

type Index =
  | { status: "loading" }
  | { status: "ready"; docs: SearchDoc[] }
  | { status: "failed" };

/**
 * The search that runs in the reader's browser: the index is a static file built
 * with the site, and the matching happens here, in this component. The arrow
 * keys move through the results, Enter opens one, Escape clears the query.
 */
export function SearchBox() {
  const router = useRouter();
  const [index, setIndex] = useState<Index>({ status: "loading" });
  // null until the address has been read: an empty box that the reader cleared
  // is not the same as a box that has not been filled yet.
  const [typed, setTyped] = useState<string | null>(null);
  const query = typed ?? "";
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  // The box and the address agree on the query. The address is read into the box
  // when the page loads and when the reader goes back or forward; at any other
  // time the box is right, also when it is empty, and is written to the address.
  //
  // No dependency list on purpose: the address can change without the box
  // changing (the nav link lands here with no query). Each branch leaves the
  // two equal, so the effect converges instead of chaining.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const fromAddress = new URLSearchParams(window.location.search).get("q") ?? "";
    const trimmed = query.trim();
    if (typed === null) {
      // Adopting the address cannot loop: the box is no longer null after it.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTyped(fromAddress);
    } else if (fromAddress !== trimmed) {
      window.history.replaceState(
        null,
        "",
        trimmed ? `/search/?q=${encodeURIComponent(trimmed)}` : "/search/",
      );
    }
  });

  useEffect(() => {
    function readAddressAgain() {
      setTyped(null);
      setActive(-1);
    }
    window.addEventListener("popstate", readAddressAgain);
    return () => window.removeEventListener("popstate", readAddressAgain);
  }, []);

  useEffect(() => {
    let live = true;
    fetch("/search-index.json")
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<SearchDoc[]>;
      })
      .then((docs) => {
        if (live) setIndex({ status: "ready", docs });
      })
      .catch(() => {
        if (live) setIndex({ status: "failed" });
      });
    return () => {
      live = false;
    };
  }, []);

  const results = useMemo(
    () => (index.status === "ready" ? searchDocs(index.docs, query) : []),
    [index, query],
  );

  // Keep the active result in view while the arrow keys move through it.
  useEffect(() => {
    if (active < 0) return;
    document.getElementById(`${listId}-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (results.length === 0) return;
      event.preventDefault();
      setActive((current) =>
        event.key === "ArrowDown"
          ? Math.min(current + 1, results.length - 1)
          : current > 0
            ? current - 1
            : -1,
      );
    } else if (event.key === "Enter" && active >= 0 && results[active]) {
      event.preventDefault();
      router.push(`/${results[active].slug}/`);
    } else if (event.key === "Escape") {
      setTyped("");
      setActive(-1);
      input.current?.focus();
    }
  }

  const searching = query.trim().length > 0;

  return (
    <div className="grid max-w-[720px] gap-4">
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-expanded={searching && index.status === "ready"}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-option-${active}` : undefined}
        aria-autocomplete="list"
        aria-label="Search posts"
        autoComplete="off"
        spellCheck={false}
        placeholder="Search posts…"
        value={query}
        onChange={(event) => {
          setTyped(event.target.value);
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
        className="w-full rounded-[14px] border border-line bg-card px-5 py-3.5 text-lg placeholder:text-soft focus:border-link"
      />
      <p role="status" aria-live="polite" className="min-h-6 text-[15px] text-soft">
        {index.status === "loading" && "Loading the search index…"}
        {index.status === "failed" && "The search index could not be loaded."}
        {index.status === "ready" &&
          !searching &&
          "Type to search every post — titles, tags and full text."}
        {index.status === "ready" &&
          searching &&
          (results.length === 0
            ? `No posts match “${query.trim()}”. Try different words.`
            : `${results.length} ${results.length === 1 ? "result" : "results"} for “${query.trim()}”.`)}
      </p>
      <ul role="listbox" id={listId} aria-label="Search results" className="grid gap-2.5">
        {results.map((doc, position) => (
          <li
            key={doc.slug}
            id={`${listId}-option-${position}`}
            role="option"
            aria-selected={position === active}
            className="rounded-[14px] bg-card px-5 py-4 aria-selected:bg-card-hover"
          >
            <Link href={`/${doc.slug}/`} className="grid gap-1.5">
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <span className="font-head text-[19px] font-semibold text-link">{doc.title}</span>
                <time dateTime={doc.date} className="text-sm text-soft">
                  {formatDate(doc.date)}
                </time>
              </span>
              <span className="text-[15px] text-soft">{doc.excerpt}</span>
              {doc.tags.length > 0 && (
                <span className="flex flex-wrap gap-1.5">
                  {doc.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-card-hover px-2.5 py-0.5 text-[13px] text-soft"
                    >
                      {tag}
                    </span>
                  ))}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}