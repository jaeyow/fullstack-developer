import path from "node:path";
import sharp from "sharp";

const cache = new Map<string, Promise<ImageInfo>>();

export type ImageInfo = { width: number; height: number; unoptimized: boolean };

/** Size of an image in public/, so that pages reserve its space. Throws if it is missing. */
export function imageInfo(src: string): Promise<ImageInfo> {
  let info = cache.get(src);
  if (!info) {
    info = read(src);
    cache.set(src, info);
  }
  return info;
}

async function read(src: string): Promise<ImageInfo> {
  const file = path.join(process.cwd(), "public", decodeURIComponent(src));
  const meta = await sharp(file, { animated: true }).metadata();
  return {
    width: meta.width,
    height: meta.pageHeight ?? meta.height,
    // Next.js would flatten or refuse these.
    unoptimized: (meta.pages ?? 1) > 1 || meta.format === "svg",
  };
}
