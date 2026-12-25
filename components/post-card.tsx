import Link from "next/link";
import { formatDate } from "@/lib/dates";
import { type Post } from "@/lib/content";

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="relative grid content-start gap-2.5 rounded-[18px] bg-card p-[22px] transition-[transform,background-color] hover:bg-card-hover motion-safe:hover:-translate-y-1">
      <time dateTime={post.date} className="text-sm text-soft">
        {formatDate(post.date)}
      </time>
      <h3 className="font-head text-[22px] leading-[1.18] font-semibold text-balance">
        <Link href={`/${post.slug}/`} className="after:absolute after:inset-0">
          {post.title}
        </Link>
      </h3>
      <p className="text-[15px] text-soft">{post.excerpt}</p>
    </article>
  );
}
