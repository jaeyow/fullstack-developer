"use client";

import { useEffect, useMemo, useRef } from "react";
import { clamp, layoutMap, placeLabel, type Dot, type MapPost } from "@/lib/post-map";

// How near the pointer must be for a dot to show its label, and how far its pull reaches.
const REACH = 95;
const PULL = 230;
// Without a reader pointing at it, the map drifts by itself after this many ms.
const IDLE = 6000;
// A label stays this long while the pointer travels towards it.
const GRACE = 250;
// On a touch screen the click comes a little after the finger is lifted, but within this many ms.
const CLICK_DELAY = 500;
// The label's border radius in globals.css.
const LABEL_CORNER = 18;

type Node = Dot & { x: number; y: number; d: number; link: HTMLAnchorElement };

/** How lit up a dot is, from 0 to 1, by the point the dots lean towards. */
const glow = (node: Node) => Math.max(0, 1 - node.d / 190);
const drawnRadius = (node: Node) => node.r + glow(node) * 3;

/**
 * The homepage's background: a dot per post, each a real link. The canvas paints the graph; the
 * links lie over it, unpainted. Everything the reader needs is in the HTML before this runs.
 *
 * It looks for `data-map-hero` (once that is scrolled away the map fades and stops taking taps),
 * `data-map-intro` (text that labels stay clear of) and `data-map-end` (dots stay above it).
 */
export function PostMap({ posts }: { posts: MapPost[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLAnchorElement>(null);
  // Places for the links until the script has measured the screen.
  const dots = useMemo(() => layoutMap(posts, { width: 600, top: 100, bottom: 800 }), [posts]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const label = labelRef.current!;
    const links = [...linksRef.current!.children] as HTMLAnchorElement[];
    const find = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-map-${name}]`)];
    const [hero] = find("hero");
    const [end] = find("end");
    const intro = find("intro");
    const header = document.querySelector("header")!;
    const c = canvas.getContext("2d")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    let nodes: Node[] = [];
    let W = 0;
    let H = 0;
    let raf = 0;
    let past = false;
    let shown: Node | null = null; // the dot whose label is showing
    let focused: Node | null = null;
    let held = false; // the pointer is on the label
    let hovering = false; // a mouse is over the page, as opposed to a finger that has left
    let lastInput = -Infinity;
    let graceUntil = 0;
    let graceTimer = 0;
    // The point the dots lean towards. It follows the target smoothly.
    const point = { x: 0, y: 0, tx: 0, ty: 0 };

    const isIdle = () =>
      !held && !focused && !(hovering && shown) && performance.now() - lastInput > IDLE;

    // Measured from where the pointer is, not from `point`, which is still on its way there.
    const nearest = () => {
      let best: Node | null = null;
      let distance = REACH;
      for (const node of nodes) {
        const d = Math.hypot(point.tx - node.x, point.ty - node.y);
        if (d < distance) {
          distance = d;
          best = node;
        }
      }
      return best;
    };

    // The label belongs to the dot's resting place, so it does not move with the dot.
    const position = () => {
      if (!shown) return;
      const texts = intro.map((element) => element.getBoundingClientRect());
      const top = Math.max(8, header.getBoundingClientRect().bottom);
      const screen = { left: 8, right: W - 8, top, bottom: H - 8 };
      const fit = () =>
        placeLabel(shown!, { width: label.offsetWidth, height: label.offsetHeight }, texts, screen);
      label.classList.remove("is-short");
      let place = fit();
      if (!place) {
        // A very small screen: cut the title to one line.
        label.classList.add("is-short");
        place = fit();
      }
      if (place) label.style.transform = `translate(${Math.round(place.x)}px,${Math.round(place.y)}px)`;
      label.classList.toggle("is-shown", Boolean(place));
    };

    const show = (node: Node | null) => {
      if (node === shown) return;
      if (shown) shown.link.style.zIndex = "";
      shown = node;
      if (!node) {
        held = false;
        label.classList.remove("is-shown");
        return;
      }
      node.link.style.zIndex = "1";
      label.textContent = node.title;
      label.href = node.link.href;
      position();
    };

    const updateLabel = () => {
      if (past) return show(null);
      if (held || (shown && performance.now() < graceUntil)) return;
      show(focused ?? (isIdle() ? null : nearest()));
    };

    const draw = () => {
      c.clearRect(0, 0, W, H);
      for (const node of nodes) node.d = Math.hypot(point.x - node.x, point.y - node.y);
      c.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const same = a.topic === b.topic;
          if (!same && (j - i) % 7) continue;
          const near = Math.max(0, 1 - Math.min(a.d, b.d) / 210);
          c.strokeStyle = `rgba(176,212,190,${(same ? 0.11 : 0.03) + near * (same ? 0.2 : 0.08)})`;
          c.beginPath();
          c.moveTo(a.x, a.y);
          c.lineTo(b.x, b.y);
          c.stroke();
        }
      }
      for (const node of nodes) {
        const near = glow(node);
        c.fillStyle = `rgba(${127 + 50 * near},${179 + 30 * near},${164 + 16 * near},${0.38 + near * 0.3})`;
        c.beginPath();
        c.arc(node.x, node.y, drawnRadius(node), 0, 7);
        c.fill();
        node.link.style.transform = `translate(${node.x}px,${node.y}px) translate(-50%,-50%)`;
      }
    };

    const frame = (t: number) => {
      const idle = isIdle();
      if (idle) {
        point.tx = W * (0.64 + 0.26 * Math.sin(t / 2300));
        point.ty = H * (0.5 + 0.3 * Math.sin(t / 1500));
      }
      point.x += (point.tx - point.x) * (idle ? 0.03 : 0.2);
      point.y += (point.ty - point.y) * (idle ? 0.03 : 0.2);
      for (const node of nodes) {
        const dx = point.x - node.hx;
        const dy = point.y - node.hy;
        const pull = Math.max(0, 1 - Math.hypot(dx, dy) / PULL) * 0.24;
        node.x += (node.hx + dx * pull + Math.sin(t / 1700 + node.phase) * 5 - node.x) * 0.1;
        node.y += (node.hy + dy * pull + Math.cos(t / 1900 + node.phase) * 5 - node.y) * 0.1;
      }
      draw();
      updateLabel();
      raf = requestAnimationFrame(frame);
    };

    // Run only while the map can be seen, and never for readers who asked for less motion.
    const play = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!reduced.matches && !document.hidden && !past) raf = requestAnimationFrame(frame);
    };

    const layout = () => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = W * ratio;
      canvas.height = H * ratio;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      const top = header.offsetHeight + 24;
      const bottom = Math.min(H, end.getBoundingClientRect().top + scrollY) - 24;
      const old = nodes;
      nodes = layoutMap(posts, { width: W, top, bottom }).map((dot, i) => {
        const link = links.find((candidate) => candidate.dataset.slug === dot.slug)!;
        const from = !reduced.matches && old[i] ? old[i] : { x: dot.hx, y: dot.hy };
        link.style.left = link.style.top = "0";
        return { ...dot, x: from.x, y: from.y, d: Infinity, link };
      });
      if (!old.length || reduced.matches) {
        point.x = point.tx = W * 0.72;
        point.y = point.ty = H * 0.48;
      }
      shown = nodes.find((node) => node.slug === shown?.slug) ?? null;
      focused = nodes.find((node) => node.slug === focused?.slug) ?? null;
      draw();
      position();
      play();
    };

    const scroll = () => {
      const was = past;
      past = scrollY > hero.offsetHeight * 0.55;
      if (past !== was) {
        canvas.classList.toggle("opacity-35", past);
        linksRef.current!.classList.toggle("is-off", past);
        updateLabel();
        play();
      }
      position();
    };

    const hold = () => {
      held = true;
      lastInput = performance.now();
      if (!shown) return;
      point.tx = shown.hx;
      point.ty = shown.hy;
    };
    const release = () => {
      if (!held) return;
      held = false;
      graceUntil = 0;
      lastInput = performance.now();
    };
    const moveTo = (x: number, y: number, travelling = true) => {
      release();
      if (!travelling) graceUntil = 0;
      else if (shown) {
        const box = label.getBoundingClientRect();
        const away = (px: number, py: number) =>
          Math.hypot(px - clamp(px, box.left, box.right), py - clamp(py, box.top, box.bottom));
        if (away(x, y) < away(point.tx, point.ty)) graceUntil = performance.now() + GRACE;
      }
      point.tx = x;
      point.ty = y;
      lastInput = performance.now();
      if (raf) return;
      point.x = x;
      point.y = y;
      updateLabel();
      clearTimeout(graceTimer);
      graceTimer = window.setTimeout(updateLabel, GRACE + 10);
    };

    // Pressing a dot can bring its label up under the finger. Until the click has arrived, that
    // label takes no part, or press and release would hit different things and nothing would open.
    let throughTimer = 0;
    const pressedAt = { x: 0, y: 0 };
    const letThrough = (on: boolean) => {
      clearTimeout(throughTimer);
      label.classList.toggle("is-through", on);
    };

    // The label's tap area reaches a little past what is drawn, so a dot can show inside it. Such
    // a dot gets the points that are nearer to it than to the label; the drawn label keeps its own.
    const dotBesideLabel = (x: number, y: number) => {
      const box = label.getBoundingClientRect();
      const corner = Math.min(LABEL_CORNER, box.width / 2, box.height / 2);
      const toLabel =
        Math.hypot(
          x - clamp(x, box.left + corner, box.right - corner),
          y - clamp(y, box.top + corner, box.bottom - corner),
        ) - corner;
      if (toLabel <= 0) return null;
      let best: Node | null = null;
      let distance = toLabel;
      for (const node of nodes) {
        const d = Math.hypot(x - node.x, y - node.y) - drawnRadius(node);
        if (d <= distance) {
          distance = d;
          best = node;
        }
      }
      return best;
    };

    const pointer = (event: PointerEvent) => {
      const { clientX: x, clientY: y } = event;
      hovering = event.pointerType === "mouse";
      if (event.target !== label) {
        const press = event.type === "pointerdown";
        if (press) {
          letThrough(true);
          pressedAt.x = x;
          pressedAt.y = y;
        }
        return moveTo(x, y, !press);
      }
      const beside = dotBesideLabel(x, y);
      if (event.type === "pointerdown") {
        // The label must not move between press and release, or there is no click. So it stays,
        // and leads to the pressed dot's article this once.
        hold();
        const node = beside ?? shown;
        if (node) label.href = node.link.href;
      } else if (beside && beside !== shown && !event.buttons) {
        moveTo(x, y); // a mouse resting on that dot gets the dot's own label
      } else {
        hold();
      }
    };
    // Once the browser scrolls with the finger it sends no more pointer events, only these.
    const touch = (event: TouchEvent) => {
      if (event.target !== label) moveTo(event.touches[0].clientX, event.touches[0].clientY);
    };
    const lift = (event: PointerEvent) => {
      clearTimeout(throughTimer);
      // After a slide there is no click to wait for.
      const slid = Math.hypot(event.clientX - pressedAt.x, event.clientY - pressedAt.y) > 15;
      if (slid || event.type === "pointercancel") letThrough(false);
      else throughTimer = window.setTimeout(letThrough, CLICK_DELAY, false);
      if (event.pointerType === "mouse" || !held) return;
      release();
      graceUntil = performance.now() + CLICK_DELAY;
    };
    const leave = () => {
      hovering = false;
      release();
    };
    const focus = (event: FocusEvent) => {
      const node = nodes.find(({ link }) => link === event.target);
      if (!node || !node.link.matches(":focus-visible")) return;
      if (past) scrollTo(0, 0); // the map is only in view at the top
      focused = node;
      held = false;
      graceUntil = 0;
      point.tx = node.hx;
      point.ty = node.hy;
      updateLabel();
    };
    const blur = () => {
      focused = null;
      updateLabel();
    };

    const stop = new AbortController();
    const passive = { passive: true, signal: stop.signal };
    addEventListener("pointermove", pointer, passive);
    addEventListener("pointerdown", pointer, passive);
    addEventListener("pointerup", lift, passive);
    addEventListener("pointercancel", lift, passive);
    addEventListener("click", () => letThrough(false), passive);
    addEventListener("touchmove", touch, passive);
    addEventListener("scroll", scroll, passive);
    document.documentElement.addEventListener("pointerleave", leave, passive);
    document.addEventListener("visibilitychange", play, passive);
    reduced.addEventListener("change", layout, passive);
    linksRef.current!.addEventListener("focusin", focus, passive);
    linksRef.current!.addEventListener("focusout", blur, passive);
    // Also fires at once, and when the fonts arrive and change the height of the header or hero.
    const resize = new ResizeObserver(layout);
    for (const element of [canvas, header, hero]) resize.observe(element);
    scroll();

    return () => {
      stop.abort();
      resize.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(graceTimer);
      clearTimeout(throughTimer);
    };
  }, [posts]);

  return (
    <>
      {/* 100svh: a phone's address bar sliding away must not rearrange the map. */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-1 h-svh w-full transition-opacity duration-400"
      />
      <nav aria-label="Post map">
        <a href="#latest" className="skip-link top-auto!">
          Skip the post map
        </a>
        <div ref={linksRef} className="map-links">
          {dots.map((dot) => (
            <a
              key={dot.slug}
              href={`/${dot.slug}/`}
              data-slug={dot.slug}
              aria-label={dot.title}
              style={{ left: `${(dot.hx / 6).toFixed(1)}%`, top: `${(dot.hy / 9).toFixed(1)}%` }}
            />
          ))}
        </div>
      </nav>
      {/* A second way to the same article for mouse and touch, so not for the keyboard. */}
      <a ref={labelRef} aria-hidden="true" tabIndex={-1} className="map-label" />
    </>
  );
}
