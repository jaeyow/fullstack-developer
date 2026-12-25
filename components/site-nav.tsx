"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { nav } from "@/lib/site";

/** The main links: a row on wide screens, a menu behind a button on small ones (see `.site-nav`). */
export function SiteNav() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const stop = new AbortController();
    const outside = (event: Event) => {
      if (!rootRef.current!.contains(event.target as Node)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current!.focus();
    };
    // Captured, so it also hears presses that the page keeps to itself.
    document.addEventListener("pointerdown", outside, { capture: true, signal: stop.signal });
    document.addEventListener("focusin", outside, { signal: stop.signal });
    document.addEventListener("keydown", key, { signal: stop.signal });
    return () => stop.abort();
  }, [open]);

  // The homepage's map reacts to presses anywhere on the page. Those on the menu are not for it.
  const keep = (event: React.SyntheticEvent) => event.stopPropagation();

  return (
    <div ref={rootRef} onPointerDown={keep} onPointerMove={keep} onTouchMove={keep}>
      <button
        ref={buttonRef}
        type="button"
        className="site-nav-button"
        aria-expanded={open}
        aria-controls="site-nav"
        aria-label="Menu"
        onClick={() => setOpen(!open)}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="26"
          height="26"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
        </svg>
      </button>
      <nav id="site-nav" aria-label="Main" className="site-nav" data-open={open}>
        {nav.map(({ label, href }) => (
          <Link key={href} href={href} className="hover:text-link" onClick={() => setOpen(false)}>
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
