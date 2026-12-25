import type { Element, Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { toString } from "hast-util-to-string";
import Image from "next/image";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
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

/** One h2 section of a page: its heading, its address, and its rendered content. */
export type Section = { id: string; title: string; content: ReactNode };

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

async function parse(markdown: string): Promise<Root> {
  return (await processor.run(processor.parse(markdown))) as Root;
}

function collect(tree: Root) {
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
  return { toc, sources };
}

async function imagesFor(sources: Set<string>) {
  const images = new Map<string, ImageInfo>();
  await Promise.all(
    [...sources]
      .filter((src) => src.startsWith("/"))
      .map(async (src) => images.set(src, await imageInfo(src))),
  );
  return images;
}

function toContent(tree: Root, images: Map<string, ImageInfo>) {
  return toJsxRuntime(tree, {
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
}

export async function renderMarkdown(markdown: string) {
  const tree = await parse(markdown);
  const { toc, sources } = collect(tree);
  const images = await imagesFor(sources);
  return { content: toContent(tree, images), toc };
}

/**
 * The page split at each h2: whatever comes before the first heading, then one
 * section per heading. The project cards on /machine-learning-projects/ use it.
 */
export async function renderSections(markdown: string) {
  const tree = await parse(markdown);
  const { sources } = collect(tree);
  const images = await imagesFor(sources);

  const intro: Root["children"] = [];
  const sections: { id: string; title: string; nodes: Root["children"] }[] = [];
  let open: (typeof sections)[number] | undefined;
  for (const node of tree.children) {
    if (node.type === "element" && node.tagName === "h2") {
      open = { id: String(node.properties.id), title: toString(node).trim(), nodes: [] };
      sections.push(open);
      continue;
    }
    (open ? open.nodes : intro).push(node);
  }

  return {
    intro: toContent({ type: "root", children: intro }, images),
    sections: sections.map(({ id, title, nodes }) => ({
      id,
      title,
      content: toContent({ type: "root", children: nodes }, images),
    })),
  };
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
