import type { Metadata } from "next";
import Link from "next/link";
import { Masthead } from "@/components/masthead";
import { formatShortDate } from "@/lib/dates";
import { posts, type Post } from "@/lib/content";

export const metadata: Metadata = {
  title: "Posts by year",
  description: "Every post of Full Stack Developer Tips, grouped by the year it was published.",
  alternates: { canonical: "/year-archive/" },
};

export default function YearArchive() {
  const years = new Map<string, Post[]>();
  for (const post of posts) {
    const year = post.date.slice(0, 4);
    const list = years.get(year) ?? [];
    list.push(post);
    years.set(year, list);
  }

  return (
    <>
      <Masthead title="Posts by year" />
      <div className="wrap py-12">
        {[...years].map(([year, list]) => (
          <section key={year} className="scroll-mt-8 pt-10 first:pt-0">
            <h2 className="mb-3 font-head text-[26px] font-semibold">
              {year} <span className="text-[20px] text-soft">({list.length})</span>
            </h2>
            <ul className="grid gap-2">
              {list.map((post) => (
                <li key={post.slug}>
                  <Link href={`/${post.slug}/`} className="text-link underline underline-offset-4">
                    {post.title}
                  </Link>{" "}
                  <time dateTime={post.date} className="text-[15px] text-soft">
                    {formatShortDate(post.date)}
                  </time>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}