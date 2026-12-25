import { expect, test, type Page } from "@playwright/test";

const button = (page: Page) => page.getByRole("button", { name: "Menu" });
const links = (page: Page) => page.getByRole("navigation", { name: "Main" }).getByRole("link");
const small = (page: Page) => page.viewportSize()!.width < 864;

test("wide screens show the links, small ones a menu button", async ({ page }) => {
  await page.goto("/");
  if (small(page)) {
    await expect(button(page)).toBeVisible();
    await expect(links(page)).toHaveCount(0);
    expect((await page.locator("header").boundingBox())!.height).toBeLessThan(90);
  } else {
    await expect(button(page)).toBeHidden();
    await expect(links(page)).toHaveCount(7);
  }
});

test.describe("the menu", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!small(page), "small screens only");
    await page.goto("/");
    await button(page).click();
    await expect(links(page)).toHaveCount(7);
  });

  test("every link can be reached and pressed", async ({ page }) => {
    for (const link of await links(page).all()) {
      await link.scrollIntoViewIfNeeded();
      await link.click({ trial: true });
    }
  });

  test("a link opens its page, not a post on the map, and closes the menu", async ({ page }) => {
    await links(page).filter({ hasText: "Tags" }).tap();
    await expect(page).toHaveURL("/tags/");
    await expect(links(page)).toHaveCount(0);
  });

  test("closes with the button, Escape and a tap outside", async ({ page }) => {
    await button(page).click();
    await expect(links(page)).toHaveCount(0);

    await button(page).click();
    await expect(links(page)).toHaveCount(7);
    await page.keyboard.press("Escape");
    await expect(links(page)).toHaveCount(0);
    await expect(button(page)).toBeFocused();

    await button(page).click();
    await expect(links(page)).toHaveCount(7);
    await page.locator("header").getByRole("link", { name: "Full Stack Developer Tips" }).tap();
    await expect(links(page)).toHaveCount(0);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the links are in view", async ({ page }) => {
    await page.goto("/");
    await expect(links(page).first()).toBeVisible();
    await expect(button(page)).toBeHidden();
  });
});
