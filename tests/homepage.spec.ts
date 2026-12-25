import { readdirSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import matter from "gray-matter";

const posts = readdirSync("content/posts")
  .filter((file) => file.endsWith(".md"))
  .map((file) => ({
    path: `/${file.slice(11, -3)}/`,
    title: matter(readFileSync(`content/posts/${file}`, "utf8")).data.title as string,
  }));

const LABEL = ".map-label.is-shown";

// Only Vercel serves the analytics script; its absence here is not an error of the page.
test.beforeEach(({ page }) =>
  page.route("**/_vercel/insights/script.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  ),
);

/** Opens the homepage. Links then report where they lead instead of going there. */
async function open(page: Page, follow = false) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.goto("/");
  // The script takes over the places of the links.
  await expect(page.locator(".map-links a").first()).toHaveAttribute("style", /translate/);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate((stay) => {
    addEventListener("click", (event) => {
      const link = (event.target as Element).closest("a");
      document.body.dataset.opened = link ? link.pathname + link.target : "nothing";
      if (stay) event.preventDefault();
    }, true);
  }, !follow);
  return errors;
}

const opened = (page: Page) =>
  page.evaluate(() => {
    const path = document.body.dataset.opened;
    delete document.body.dataset.opened;
    return path;
  });

async function centre(page: Page, selector: string) {
  const box = (await page.locator(selector).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, ...{ box } };
}

const dot = (path: string) => `.map-links a[href="${path}"]`;

/** Points at a dot with the mouse, or drags a finger to it. */
async function pointAt(page: Page, x: number, y: number, touch: boolean) {
  if (!touch) return page.mouse.move(x, y, { steps: 3 });
  const cdp = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", points: { x: number; y: number }[]) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  const from = x > 100 ? x - 60 : x + 60;
  await send("touchStart", [{ x: from, y }]);
  await send("touchMove", [{ x: (from + x) / 2, y }]);
  await send("touchMove", [{ x, y }]);
  await send("touchEnd", []);
  await cdp.detach();
}

async function press(page: Page, x: number, y: number, touch: boolean) {
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

// The dots are checked in parts, side by side.
const PARTS = 5;
const parts = Array.from({ length: PARTS }, (_, part) => ({
  name: `part ${part + 1} of ${PARTS}`,
  some: posts.filter((_, i) => i % PARTS === part),
}));

async function checkDotsAndLabels(page: Page, touch: boolean, some: typeof posts) {
  for (const { path, title } of some) {
    await test.step(path, async () => {
      // The dot, tapped without warning: a fresh page, so no label of another dot is in the way.
      const errors = await open(page);
      let at = await centre(page, dot(path));
      await press(page, at.x, at.y, touch);
      expect(await opened(page), "the dot").toBe(path);

      // Its label: a tap shows it too, a mouse has to stay on the dot.
      at = await centre(page, dot(path));
      if (!touch) await pointAt(page, at.x, at.y, touch);
      await expect(page.locator(LABEL)).toHaveText(title);
      const label = await centre(page, LABEL);
      expect(label.box.x).toBeGreaterThanOrEqual(0);
      expect(label.box.x + label.box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
      for (const text of await page.locator("[data-map-intro]").all()) {
        const box = (await text.boundingBox())!;
        const apart =
          label.box.x >= box.x + box.width ||
          label.box.x + label.box.width <= box.x ||
          label.box.y >= box.y + box.height ||
          label.box.y + label.box.height <= box.y;
        expect(apart, "the label is clear of the intro").toBe(true);
      }
      if (!touch) await page.mouse.move(label.x, label.y, { steps: 12 });
      await press(page, label.x, label.y, touch);
      expect(await opened(page), "the label").toBe(path);
      expect(errors).toEqual([]);
    });
  }
}

test("has one named dot per post", async ({ page }) => {
  await open(page);
  const links = page.getByRole("navigation", { name: "Post map" }).locator(".map-links").getByRole("link");
  const found = await links.evaluateAll((all) =>
    all.map((link) => ({ path: link.getAttribute("href")!, title: link.getAttribute("aria-label")! })),
  );
  const sort = (list: typeof posts) => list.toSorted((a, b) => a.path.localeCompare(b.path));
  expect(sort(found)).toEqual(sort(posts));
});

for (const { name, some } of parts) {
  test(`every dot and its label open the right article, ${name}`, async ({ page, hasTouch }) => {
    test.setTimeout(60_000);
    await checkDotsAndLabels(page, Boolean(hasTouch), some);
  });
}

test("a finger sliding over the map shows labels", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "touch only");
  await open(page);
  const { path, title } = posts[posts.length - 1];
  const at = await centre(page, dot(path));
  await pointAt(page, at.x, at.y, true);
  await expect(page.locator(LABEL)).toHaveText(title);
  expect(await opened(page), "sliding opens nothing").toBeUndefined();
});

test("a dot opens its article in the same tab", async ({ page, hasTouch, context }) => {
  await open(page, true);
  const at = await centre(page, dot(posts[0].path));
  await press(page, at.x, at.y, Boolean(hasTouch));
  await page.waitForURL(`**${posts[0].path}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(posts[0].title);
  expect(context.pages()).toHaveLength(1);
});

/** Where the dots are now, and how far each is outside the drawn label (negative: covered by it). */
const places = (page: Page) =>
  page.locator(".map-links a").evaluateAll((links) => {
    const label = document.querySelector(".map-label.is-shown")?.getBoundingClientRect();
    return links.map((link) => {
      const box = link.getBoundingClientRect();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      let outside = Infinity;
      if (label) {
        const corner = Math.min(18, label.height / 2);
        const dx = Math.max(label.left + corner - x, x - label.right + corner, 0);
        const dy = Math.max(label.top + corner - y, y - label.bottom + corner, 0);
        outside = Math.hypot(dx, dy) - corner;
      }
      return { path: link.getAttribute("href")!, x, y, outside };
    });
  });

async function checkDotsBesideLabels(page: Page, touch: boolean, some: typeof posts) {
  let beside = 0;
  let covered = 0;
  for (const { path, title } of some) {
    await test.step(path, async () => {
      const showLabel = async () => {
        // A fresh page, and a mouse that jumps to the dot, so no other label is in the way.
        if (!touch) await page.mouse.move(1, 1);
        await open(page);
        const own = (await places(page)).find((place) => place.path === path)!;
        // By tapping: right after a slide the browser takes a tap as the end of the slide.
        if (touch) await press(page, own.x, own.y, touch);
        else await page.mouse.move(own.x, own.y);
        await expect(page.locator(LABEL)).toHaveText(title);
        await opened(page); // forget the tap
      };
      await showLabel();
      // Every dot that shows near the label, and the covered one nearest to its edge.
      const near = (await places(page))
        .filter((place) => place.path !== path && place.outside < 12)
        .toSorted((a, b) => b.outside - a.outside);
      const showing = near.filter((place) => place.outside > 0);
      for (const [i, { path: other }] of near.slice(0, showing.length + 1).entries()) {
        if (i) await showLabel();
        const at = (await places(page)).find((place) => place.path === other)!;
        if (Math.abs(at.outside) < 1) continue; // on the very edge, and the dots drift
        await press(page, at.x, at.y, touch);
        if (at.outside > 0) {
          expect(await opened(page), `the dot of ${other}`).toBe(other);
          beside++;
        } else {
          expect(await opened(page), `the label over the dot of ${other}`).toBe(path);
          covered++;
        }
      }
    });
  }
  // At this size there are plenty of both; at others the dots may lie too far apart.
  if (page.viewportSize()!.width === 390) {
    expect(beside, "dots beside an open label").toBeGreaterThan(0);
    expect(covered, "dots under an open label").toBeGreaterThan(0);
  }
}

for (const { name, some } of parts) {
  test(`a dot beside an open label opens its own article, ${name}`, async ({ page, hasTouch }) => {
    test.setTimeout(60_000);
    await checkDotsBesideLabels(page, Boolean(hasTouch), some);
  });
}

test("dots pressed one after another open their own articles", async ({ page, hasTouch }) => {
  test.setTimeout(120_000);
  await open(page);
  let pressed = 0;
  for (const { path, title } of [...posts, ...posts.toReversed()]) {
    const at = (await places(page)).find((place) => place.path === path)!;
    if (at.outside < 1) continue; // covered by the label of the one before
    await press(page, at.x, at.y, Boolean(hasTouch));
    expect(await opened(page), `the dot of ${path}`).toBe(path);
    pressed++;
    // Its label comes up, unless another dot is nearer. Then the next dots are measured.
    await page
      .waitForFunction(
        ([selector, text]) => document.querySelector(selector)?.textContent === text,
        [LABEL, title],
        { timeout: 400 },
      )
      .catch(() => {});
  }
  expect(pressed).toBeGreaterThan(posts.length);
});

test("the label holds still while pointed at", async ({ page, hasTouch }) => {
  test.skip(Boolean(hasTouch), "a mouse only");
  await open(page);
  const at = await centre(page, dot(posts[0].path));
  await pointAt(page, at.x, at.y, false);
  await expect(page.locator(LABEL)).toHaveText(posts[0].title);
  const before = await centre(page, LABEL);
  await page.mouse.move(before.x, before.y, { steps: 8 });
  await page.waitForTimeout(7000); // longer than it takes the map to start drifting by itself
  expect(await centre(page, LABEL)).toEqual(before);
  await expect(page.locator(LABEL)).toHaveText(posts[0].title);
});

test("nothing scrolls sideways", async ({ page }) => {
  await open(page);
  for (const topic of [null, ...(await page.locator("summary").all())]) {
    await topic?.click();
    const [content, screen] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect(content).toBeLessThanOrEqual(screen);
  }
  await page.evaluate(() => scrollTo(500, 0));
  expect(await page.evaluate(() => scrollX)).toBe(0);
});

test("dots let go once the reader has scrolled to the posts", async ({ page, hasTouch }) => {
  await open(page);
  await page.locator("#latest").evaluate((element) => element.scrollIntoView());
  await expect(page.locator(".map-links")).toHaveClass(/is-off/);
  const all = await page.locator(".map-links a").evaluateAll((links) =>
    links.map((link) => {
      const box = link.getBoundingClientRect();
      const top = document.elementFromPoint(box.x + 22, box.y + 22);
      return Boolean(top?.closest(".map-links, .map-label"));
    }),
  );
  expect(all).not.toContain(true);
  const card = page.locator("#latest article a").first();
  const href = await card.getAttribute("href");
  const at = (await page.locator("#latest article").first().boundingBox())!;
  await press(page, at.x + 40, at.y + 40, Boolean(hasTouch));
  expect(await opened(page)).toBe(href);
  await expect(page.locator(LABEL)).toHaveCount(0);
});

test("cards win over dots at every scroll position", async ({ page }) => {
  await open(page);
  const hero = await page.locator("[data-map-hero]").evaluate((element) => element.clientHeight);
  for (let y = 0; y < hero * 0.7; y += 40) {
    await page.evaluate((top) => scrollTo(0, top), y);
    const covered = await page.locator("#latest article").evaluateAll((cards) =>
      cards.some((card) => {
        const box = card.getBoundingClientRect();
        for (let py = box.top + 2; py < Math.min(innerHeight, box.bottom); py += 12)
          for (let px = box.left + 20; px < box.right - 20; px += 12)
            if (document.elementFromPoint(px, py)?.closest(".map-links")) return true;
        return false;
      }),
    );
    expect(covered, `scrolled ${y}px`).toBe(false);
  }
});

test("works by keyboard", async ({ page }) => {
  await open(page, true);
  await page.locator(".map-links a").first().focus();
  await page.keyboard.press("Tab");
  const link = page.locator(".map-links a").nth(1);
  await expect(link).toBeFocused();
  await expect(page.locator(LABEL)).toHaveText((await link.getAttribute("aria-label"))!);
  expect(await link.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe("solid");
  const href = await link.getAttribute("href");
  await page.keyboard.press("Enter");
  await page.waitForURL(`**${href}`);
});

/** Whether the picture changes by itself. */
async function moves(page: Page) {
  const picture = () => page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const before = await picture();
  await page.waitForTimeout(400);
  return before !== (await picture());
}

test("moves only while the map is in view", async ({ page }) => {
  await open(page);
  expect(await moves(page)).toBe(true);

  const hide = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "hidden", { value, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await hide(true);
  expect(await moves(page)).toBe(false);
  await hide(false);
  expect(await moves(page)).toBe(true);

  await page.locator("#latest").evaluate((element) => element.scrollIntoView());
  await expect(page.locator(".map-links")).toHaveClass(/is-off/);
  expect(await moves(page)).toBe(false);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator(".map-links")).not.toHaveClass(/is-off/);
  expect(await moves(page)).toBe(true);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the map is still", async ({ page, hasTouch }) => {
    await open(page);
    const drawn = await page.locator("canvas").evaluate((canvas: HTMLCanvasElement) =>
      canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data.some(Boolean),
    );
    expect(drawn).toBe(true);
    expect(await moves(page)).toBe(false);
    const at = await centre(page, dot(posts[0].path));
    await pointAt(page, at.x, at.y, Boolean(hasTouch));
    await expect(page.locator(LABEL)).toHaveText(posts[0].title);
    expect(await moves(page)).toBe(false);
  });

  for (const { name, some } of parts) {
    test(`every dot and its label open the right article, ${name}`, async ({ page, hasTouch }) => {
      test.setTimeout(60_000);
      await checkDotsAndLabels(page, Boolean(hasTouch), some);
    });

    test(`a dot beside an open label opens its own article, ${name}`, async ({ page, hasTouch }) => {
      test.setTimeout(60_000);
      await checkDotsBesideLabels(page, Boolean(hasTouch), some);
    });
  }
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the text and the links are in the page", async ({ page }) => {
    await page.route(/\.woff2/, () => {}); // fonts that never arrive
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Latest posts" })).toBeVisible();
    await expect(page.locator(".map-links a")).toHaveCount(posts.length);
  });
});
