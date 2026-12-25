import type { Element, Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { toString } from "hast-util-to-string";
import Image from "next/image";
import Link from "next/link";
import type { ComponentProps } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import rehypeShiki from "@shikijs/rehype";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { SKIP, visit } from "unist-util-visit";
import { CodeBlock } from "@/components/code-block";
import { imageInfo, type ImageInfo } from "./images";

export type TocEntry = { id: string; text: string; depth: 2 | 3 };

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(tidy)
  .use(rehypeSlug)
  .use(rehypeShiki, {
    themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
    defaultColor: "light-dark()",
    defaultLanguage: "text",
  });

/** The page title is the only h1, and a picture without alt text takes its figure's caption. */
function tidy() {
  return (tree: Root) => {
    visit(tree, "element", (node) => {
      if (node.tagName === "h1") node.tagName = "h2";
      if (node.tagName !== "figure") return;
      let caption = "";
      visit(node, { tagName: "figcaption" }, (el) => {
        caption = toString(el as Element).trim();
      });
      visit(node, { tagName: "img" }, (el) => {
        (el as Element).properties.alt ||= caption;
      });
    });
  };
}

export async function renderMarkdown(markdown: string) {
  const tree = (await processor.run(processor.parse(markdown))) as Root;

  const toc: TocEntry[] = [];
  const sources = new Set<string>();
  visit(tree, "element", (node) => {
    if (node.tagName === "h2" || node.tagName === "h3") {
      toc.push({
        id: String(node.properties.id),
        text: toString(node).trim(),
        depth: node.tagName === "h2" ? 2 : 3,
      });
      return SKIP;
    }
    if (node.tagName === "img") sources.add(String(node.properties.src));
  });

  const images = new Map<string, ImageInfo>();
  await Promise.all(
    [...sources]
      .filter((src) => src.startsWith("/"))
      .map(async (src) => images.set(src, await imageInfo(src))),
  );

  const content = toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    components: {
      a: Anchor,
      pre: CodeBlock,
      table: (props) => (
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Table">
          <table {...props} />
        </div>
      ),
      img: ({ src, alt = "", style }) => {
        const info = images.get(String(src));
        // Pictures hosted elsewhere, such as build status badges.
        // eslint-disable-next-line @next/next/no-img-element
        if (!info) return <img src={src} alt={alt} style={style} loading="lazy" />;
        return (
          <Image
            src={String(src)}
            alt={alt}
            style={style}
            {...info}
            sizes="(min-width: 760px) 720px, 100vw"
          />
        );
      },
    },
  });

  return { content, toc };
}

function Anchor({ href = "", children, ...props }: ComponentProps<"a">) {
  if (/^https?:/.test(href)) {
    return (
      <a {...props} href={href} target="_blank" rel="noopener">
        {children}
      </a>
    );
  }
  if (href.startsWith("/") && !href.startsWith("/images/")) {
    return (
      <Link {...props} href={href}>
        {children}
      </Link>
    );
  }
  return (
    <a {...props} href={href}>
      {children}
    </a>
  );
}
