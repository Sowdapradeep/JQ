import { expect, test, type Page } from "@playwright/test";
import { postProblem, signInTo } from "./helpers";

async function assertNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
}

async function assertNavIconsInsidePill(page: Page) {
  const nav = page.locator("header nav").first();
  await expect(nav).toBeVisible({ timeout: 20_000 });
  const navBox = await nav.boundingBox();
  expect(navBox).not.toBeNull();
  if (!navBox) return;

  const childrenBoxes = await page.evaluate(() => {
    const navEl = document.querySelector("header nav");
    if (!navEl) return [];
    const controls = Array.from(navEl.querySelectorAll("a, button"));
    return controls
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          label: el.getAttribute("aria-label") || el.textContent?.trim() || el.tagName,
          left: rect.left,
          right: rect.right,
          width: rect.width,
          height: rect.height,
        };
      })
      .filter((r) => r.width > 0 && r.height > 0);
  });

  expect(childrenBoxes.length).toBeGreaterThan(0);
  for (const box of childrenBoxes) {
    expect(box.left, `${box.label} clipped left of nav pill`).toBeGreaterThanOrEqual(navBox.x - 1);
    expect(box.right, `${box.label} overflowed right edge of nav pill`).toBeLessThanOrEqual(navBox.x + navBox.width + 1);
  }
}

async function assertElementWithinViewport(page: Page, locator: ReturnType<Page["locator"]>, maxHeightPx?: number) {
  await expect(locator).toBeVisible({ timeout: 20_000 });
  const box = await locator.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  if (box && viewport) {
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
    if (maxHeightPx !== undefined) {
      expect(box.height).toBeLessThanOrEqual(maxHeightPx);
    }
  }
}

test.describe("Mobile responsive layout & proportions", () => {
  test("public routes fit nav icons inside bar, render compact drawer menu, and have no overflow", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/");
    await assertNoHorizontalOverflow(page);
    await assertNavIconsInsidePill(page);

    const header = page.getByRole("banner");
    await assertElementWithinViewport(page, header, 64);

    const heroHeading = page.locator("h1").first();
    await assertElementWithinViewport(page, heroHeading);
    const h1FontSize = await heroHeading.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(h1FontSize).toBeLessThanOrEqual(48);

    const heroCta = page.locator("section").first().getByRole("link").first();
    await assertElementWithinViewport(page, heroCta, 52);

    // Mobile drawer menu opens with structured compact rows (not giant hero words)
    const menuTrigger = page.getByRole("button", { name: "Open navigation" });
    await assertElementWithinViewport(page, menuTrigger, 44);
    await menuTrigger.click();
    const mobileDialog = page.getByRole("dialog");
    await assertElementWithinViewport(page, mobileDialog);
    await assertElementWithinViewport(page, mobileDialog.getByRole("link", { name: /post a problem/i }), 48);
    await assertElementWithinViewport(page, mobileDialog.getByRole("link", { name: /discover/i }), 56);
    await assertElementWithinViewport(page, mobileDialog.getByRole("link", { name: /settings/i }), 56);
    await page.keyboard.press("Escape");

    for (const route of ["/problems", "/clans", "/treasure-hunt", "/sign-in"]) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      await assertNoHorizontalOverflow(page);
      await assertNavIconsInsidePill(page);

      const h1 = page.locator("h1").first();
      if ((await h1.count()) > 0) {
        await assertElementWithinViewport(page, h1);
        const fontSize = await h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
        expect(fontSize).toBeLessThanOrEqual(48);

        const bannerBox = await page.getByRole("banner").boundingBox();
        const h1Box = await h1.boundingBox();
        if (bannerBox && h1Box) {
          expect(h1Box.y).toBeGreaterThanOrEqual(bannerBox.y + bannerBox.height - 2);
        }
      }
    }
  });

  test("signed-in narrow phone keeps all bar icons inside pill, opens Chats list directly, and opens thread on tap", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 780 });

    const peerName = `ChatPeer ${Date.now()}`;
    await signInTo(page, peerName, "/profile");
    const uniqueProblem = `Mobile nav problem ${Date.now()}`;
    await postProblem(page, uniqueProblem);

    await signInTo(page, "Mobile Tester", "/feed");

    // All navbar icons (hamburger, logo, search, chat, bell, avatar, +) fit cleanly inside the bar at 360px
    await assertNoHorizontalOverflow(page);
    await assertNavIconsInsidePill(page);

    const header = page.getByRole("banner");
    const sortNav = page.getByRole("navigation", { name: "Feed sort" });
    await assertElementWithinViewport(page, header, 64);
    await assertElementWithinViewport(page, sortNav);

    const headerBox = await header.boundingBox();
    const sortNavBox = await sortNav.boundingBox();
    expect(headerBox && sortNavBox ? sortNavBox.y >= headerBox.y + headerBox.height - 2 : false).toBe(true);

    // Verify proportional scaling from 412px down to ultra-narrow 280px viewports
    for (const width of [412, 360, 320, 280]) {
      await page.setViewportSize({ width, height: 780 });
      await assertNoHorizontalOverflow(page);
      await assertNavIconsInsidePill(page);
    }

    await page.setViewportSize({ width: 412, height: 780 });
    await page.waitForTimeout(250);
    const plusAt412 = await page.locator("header nav a[href='/problems/new']").last().boundingBox();
    expect(plusAt412).not.toBeNull();
    await page.setViewportSize({ width: 280, height: 780 });
    await expect
      .poll(async () => (await page.locator("header nav a[href='/problems/new']").last().boundingBox())?.width ?? 999)
      .toBeLessThan(plusAt412!.width);
    await page.setViewportSize({ width: 360, height: 780 });

    // Opening /chat directly displays People on Connectify contacts right away before searching
    await page.locator("header nav").getByRole("link", { name: /chats/i }).click();
    await expect(page).toHaveURL(/\/chat$/, { timeout: 20_000 });
    await expect(page.getByText("People on Connectify")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("link", { name: new RegExp(peerName, "i") }).first()).toBeVisible();

    // Send a DM so Mobile Tester already has an existing thread in overview.threads
    await page.getByRole("tab", { name: "Friends" }).click();
    await page.getByRole("tab", { name: "All" }).click();
    await page.getByPlaceholder("Search friends, colleagues, clans…").fill(peerName);
    await page.getByRole("link", { name: new RegExp(peerName, "i") }).first().click();
    await expect(page).toHaveURL(/\/chat\?dm=/, { timeout: 20_000 });
    await page.getByPlaceholder("Write a message…").fill("Hey from mobile");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("log", { name: "Chat messages" })).toContainText("Hey from mobile");

    // Navigate back to Feed, click navbar Chat icon directly -> must go straight to /chat (no chooser) AND show the Chats column (not jump directly into the DM)
    await page.goto("/feed");
    await page.locator("header nav").getByRole("link", { name: /chats/i }).click();
    await expect(page).toHaveURL(/\/chat$/, { timeout: 20_000 });
    await assertNoHorizontalOverflow(page);
    await assertNavIconsInsidePill(page);

    // Chats column is visible on mobile even with existing DM threads!
    await expect(page.getByRole("tab", { name: "Friends" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Clans" })).toBeVisible();
    await expect(page.getByPlaceholder("Search friends, colleagues, clans…")).toBeVisible();

    // Clicking the thread from the Chats column opens that conversation
    await page.getByRole("link", { name: new RegExp(peerName, "i") }).first().click();
    await expect(page).toHaveURL(/\/chat\?dm=/, { timeout: 20_000 });
    await expect(page.getByRole("log", { name: "Chat messages" })).toContainText("Hey from mobile");
  });
});
