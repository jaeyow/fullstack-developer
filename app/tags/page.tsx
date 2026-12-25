import type { Metadata } from "next";
import Link from "next/link";
import { Masthead } from "@/components/masthead";
import { formatDate } from "@/lib/dates";
import { tagIndex } from "@/lib/content";

export const metadata: Metadata = { title: "Tags", alternates: { canonical: "/tags/" } };

export default function Tags() {
  const tags = tagIndex();
  return (
    <>
      <Masthead title="Posts by tag" />
      <div className="wrap py-12">
        <ul className="flex flex-wrap gap-2.5">
          {tags.map((tag) => (
            <li key={tag.slug}>
              <a
                href={`#${tag.slug}`}
                className="inline-block rounded-full bg-card px-4 py-1.5 text-[15px] hover:bg-card-hover"
              >
                {tag.name} <span className="text-soft">{tag.posts.length}</span>
              </a>
            </li>
          ))}
        </ul>
        {tags.map((tag) => (
          <section key={tag.slug} id={tag.slug} className="scroll-mt-8 pt-12">
            <h2 className="mb-3 font-head text-[26px] font-semibold">{tag.name}</h2>
            <ul className="grid gap-2">
              {tag.posts.map((post) => (
                <li key={post.slug}>
                  <Link href={`/${post.slug}/`} className="text-link underline underline-offset-4">
                    {post.title}
                  </Link>{" "}
                  <time dateTime={post.date} className="text-[15px] text-soft">
                    {formatDate(post.date)}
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
