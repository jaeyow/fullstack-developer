import type { Metadata } from "next";
import Link from "next/link";
import { Masthead } from "@/components/masthead";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Masthead title="This page does not exist">
      <p className="text-lg text-soft">
        The address may be mistyped.{" "}
        <Link href="/search/" className="text-link underline underline-offset-4">
          Try searching
        </Link>{" "}
        or <Link href="/" className="text-link underline underline-offset-4">see all posts</Link>.
      </p>
    </Masthead>
  );
}
