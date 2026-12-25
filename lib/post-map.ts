import { topics, type Topic } from "./site";

/** All the map needs of a post. It is sent to the browser, so keep the rest of the post out. */
export type MapPost = { slug: string; title: string; topic: Topic };

/** A dot at its resting place, in px. */
export type Dot = MapPost & { hx: number; hy: number; r: number; phase: number };

/** The part of the screen the dots may use. */
export type Area = { width: number; top: number; bottom: number };

const EDGE = 26;
// Dots this far apart keep their 44px tap areas apart while they drift.
const APART = 56;

/**
 * One ring of dots per topic, placed from the posts themselves, so a new Markdown file adds its
 * dot with no other change. The same posts and area always give the same map.
 */
export function layoutMap(posts: MapPost[], { width, top, bottom }: Area): Dot[] {
  const wide = width > 700;
  const height = bottom - top;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const dots = topics.flatMap((topic, i) => {
    const group = posts.filter((post) => post.topic === topic);
    const cx = width * (wide ? 0.17 + 0.33 * (i % 3) : 0.27 + 0.46 * (i % 2));
    const cy = top + height * (wide ? (i < 3 ? 0.25 : 0.75) : 0.17 + 0.33 * (i >> 1));
    const rx = width * (wide ? 0.15 : 0.2);
    const ry = height * (wide ? 0.21 : 0.14);
    return group.map(({ slug, title }, j): Dot => {
      const angle = (j / group.length) * Math.PI * 2 + i + random() * 0.25;
      const spread = 0.74 + 0.32 * random();
      return {
        slug,
        title,
        topic,
        hx: cx + Math.cos(angle) * spread * rx,
        hy: cy + Math.sin(angle) * spread * ry,
        r: 3.5 + random() * 3.5,
        phase: random() * 6.28,
      };
    });
  });

  // Push dots that sit too close apart, as far as the area has room for.
  const apart = Math.min(APART, Math.sqrt((width * height) / Math.max(1, dots.length)) * 0.85);
  for (let round = 0; round < 300; round++) {
    let moved = false;
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
        const a = dots[i];
        const b = dots[j];
        const dx = b.hx - a.hx;
        const dy = b.hy - a.hy;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance >= apart - 0.5) continue;
        const push = (apart - distance) / 2 / distance;
        a.hx -= dx * push;
        a.hy -= dy * push;
        b.hx += dx * push;
        b.hy += dy * push;
        moved = true;
      }
    }
    for (const dot of dots) {
      dot.hx = clamp(dot.hx, EDGE, width - EDGE);
      dot.hy = clamp(dot.hy, top, bottom);
    }
    if (!moved) break;
  }
  return dots;
}

export type Box = { left: number; top: number; right: number; bottom: number };

const GAP = 10;

/**
 * Where a label goes: as close to its dot as it can, inside `screen` and clear of the `texts`.
 * Null when there is no such place.
 */
export function placeLabel(
  dot: { hx: number; hy: number },
  label: { width: number; height: number },
  texts: Box[],
  screen: Box,
) {
  const { width: w, height: h } = label;
  const maxX = screen.right - w;
  const xs = [
    clamp(dot.hx - w / 2, screen.left, maxX),
    dot.hx + 24,
    dot.hx - 24 - w,
    ...texts.flatMap((text) => [text.right + GAP, text.left - GAP - w]),
  ];
  const ys = [
    dot.hy - h - 16, // just above the dot, where a finger does not hide it
    dot.hy + 20,
    clamp(dot.hy - h / 2, screen.top, screen.bottom - h),
    ...texts.flatMap((text) => [text.top - GAP - h, text.bottom + GAP]),
  ];
  let best: { x: number; y: number } | null = null;
  let bestDistance = Infinity;
  for (const y of ys) {
    for (const x of xs) {
      if (x < screen.left || x > maxX || y < screen.top || y > screen.bottom - h) continue;
      const overlaps = (box: Box, gap: number) =>
        x < box.right + gap && x + w > box.left - gap && y < box.bottom + gap && y + h > box.top - gap;
      if (texts.some((text) => overlaps(text, GAP - 2))) continue;
      const own = { left: dot.hx, right: dot.hx, top: dot.hy, bottom: dot.hy };
      const distance =
        Math.hypot(dot.hx - clamp(dot.hx, x, x + w), dot.hy - clamp(dot.hy, y, y + h)) +
        (overlaps(own, 14) ? 1e4 : 0); // over its own dot only when nothing else is free
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { x, y };
      }
    }
  }
  return best;
}

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
