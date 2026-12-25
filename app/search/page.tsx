import type { Metadata } from "next";
import { Masthead } from "@/components/masthead";
import { SearchBox } from "@/components/search-box";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search every post of Full Stack Developer Tips — titles, tags and full text, right in your browser.",
  alternates: { canonical: "/search/" },
};

export default function Search() {
  return (
    <>
      <Masthead title="Search">
        <p className="max-w-[52ch] text-lg text-soft">
          Every post, searched in your browser — titles, tags and full text. Use the arrow keys to
          move through the results and Enter to open one.
        </p>
      </Masthead>
      <div className="wrap py-12">
        <SearchBox />
      </div>
    </>
  );
}