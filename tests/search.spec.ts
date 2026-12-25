import { expect, test, type Page } from "@playwright/test";

const box = (page: Page) => page.getByRole("combobox", { name: "Search posts" });
const results = (page: Page) => page.getByRole("option");

/** The box, the address and the results all show this query. */
async function shows(page: Page, query: string) {
  await expect(box(page)).toHaveValue(query);
  await expect(page).toHaveURL(query ? `/search/?q=${encodeURIComponent(query)}` : "/search/");
  if (query) await expect(results(page).first()).toBeVisible();
  else await expect(results(page)).toHaveCount(0);
}

const clear = {
  Escape: (page: Page) => page.keyboard.press("Escape"),
  "select all and Delete": async (page: Page) => {
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Delete");
  },
  Backspace: async (page: Page) => {
    for (let left = 3; left > 0; left--) await page.keyboard.press("Backspace");
  },
};

for (const [name, empty] of Object.entries(clear)) {
  test(`${name} clears the search`, async ({ page }) => {
    await page.goto("/search/?q=aws");
    await shows(page, "aws");
    await box(page).focus();
    await page.keyboard.press("End");
    await empty(page);
    await shows(page, "");
    await page.keyboard.type("python");
    await shows(page, "python");
  });
}

test("the search survives the menu link and going back", async ({ page }) => {
  const menu = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Search" });
  await page.goto("/search/");
  await box(page).pressSequentially("dynamodb");
  await shows(page, "dynamodb");
  const button = page.getByRole("button", { name: "Menu" });
  if (await button.isVisible()) await button.click();
  await menu.click();
  await shows(page, "dynamodb");

  await box(page).press("ArrowDown");
  await box(page).press("Enter");
  await expect(page).not.toHaveURL(/\/search\//);
  await page.goBack();
  await shows(page, "dynamodb");
});
