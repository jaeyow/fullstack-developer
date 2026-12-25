import type { TocEntry } from "@/lib/markdown";

function Entries({ entries }: { entries: TocEntry[] }) {
  return (
    <ol className="grid gap-2 text-[15px] leading-snug">
      {entries.map((entry) => (
        <li key={entry.id} className={entry.depth === 3 ? "pl-4" : undefined}>
          <a href={`#${entry.id}`} className="text-soft hover:text-link">
            {entry.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

/** Beside the text on wide screens, folded above it on narrow ones. */
export function Toc({ entries }: { entries: TocEntry[] }) {
  if (entries.length < 2) return null;
  return (
    <>
      <details className="mb-10 rounded-xl bg-card px-5 py-4 lg:hidden">
        <summary className="cursor-pointer font-head text-lg font-semibold">On this page</summary>
        <nav aria-label="On this page" className="mt-4">
          <Entries entries={entries} />
        </nav>
      </details>
      <nav
        aria-label="On this page"
        className="sticky top-8 hidden max-h-[calc(100vh-4rem)] overflow-y-auto lg:block"
      >
        <p className="mb-4 font-head text-lg font-semibold">On this page</p>
        <Entries entries={entries} />
      </nav>
    </>
  );
}
