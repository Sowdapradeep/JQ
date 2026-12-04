import { expect, test } from "@playwright/test";
import { postProblem, signInTo } from "./helpers";

test.describe("Social Feed & Chat workspace", () => {
  test("starts Feed directly with posts and supports reactions, comments, and Friends/Colleagues/Clans Chat", async ({ page }) => {
    const uniqueTitle = `Feed post traffic bottleneck ${Date.now()}`;
    const commentText = `Seeing this same issue every morning ${Date.now()}`;
    const dmText = `Hey Feed Author, let us team up! ${Date.now()}`;

    await signInTo(page, "Feed Author", "/");

    const navLinks = page.locator("header nav a");
    await expect(navLinks.nth(1)).toHaveText("Discover");
    await expect(navLinks.nth(2)).toHaveText("Feed");
    await expect(navLinks.nth(3)).toHaveText("Problems");

    await navLinks.nth(2).click();
    await expect(page).toHaveURL(/\/feed$/, { timeout: 20_000 });
    const sortNav = page.getByRole("navigation", { name: "Feed sort" });
    await expect(sortNav).toBeVisible({ timeout: 20_000 });
    const headerBox = await page.getByRole("banner").boundingBox();
    const sortNavBox = await sortNav.boundingBox();
    expect(headerBox && sortNavBox ? sortNavBox.y > headerBox.y + headerBox.height : false).toBe(true);
    await expect(page.getByText("Notice a real-world problem worth fixing?")).toBeInViewport();
    await expect(page.getByRole("heading", { name: /community feed/i })).toHaveCount(0);
    await expect(page.locator("header nav").getByRole("link", { name: /chats/i })).toBeVisible();

    await postProblem(page, uniqueTitle, { tags: "transport" });
    await page.goto("/feed");

    const postCard = page.getByTestId("feed-post-card").filter({ hasText: uniqueTitle });
    await expect(postCard).toBeVisible();
    await expect(postCard.getByRole("button", { name: "Your problem" })).toBeDisabled();

    await signInTo(page, "Feed Reader", "/feed");

    const readerCard = page.getByTestId("feed-post-card").filter({ hasText: uniqueTitle });
    await expect(readerCard).toBeVisible();

    const faceButton = readerCard.getByRole("button", { name: "I face this too" });
    await expect(faceButton).toHaveAttribute("aria-pressed", "false");
    await faceButton.click();

    await expect(readerCard.getByRole("button", { name: "Facing this" })).toHaveAttribute("aria-pressed", "true");
    await expect(readerCard).toContainText("1 person faces this");

    await readerCard.getByRole("button", { name: "Comment", exact: true }).click();
    await readerCard.getByPlaceholder("Write a comment…").fill(commentText);
    await readerCard.getByRole("button", { name: "Post", exact: true }).click();

    await expect(readerCard).toContainText(commentText);
    await expect(readerCard).toContainText("1 comment");

    await page.reload();
    const reloadedCard = page.getByTestId("feed-post-card").filter({ hasText: uniqueTitle });
    await expect(reloadedCard.getByRole("button", { name: "Facing this" })).toHaveAttribute("aria-pressed", "true");
    await expect(reloadedCard).toContainText(commentText);

    // Open Chats workspace via Chat icon in navbar, search Feed Author, send a message, and reload to verify persistence.
    await page.locator("header nav").getByRole("link", { name: /chats/i }).click();
    await expect(page).toHaveURL(/\/chat$/, { timeout: 20_000 });
    await expect(page.getByRole("tab", { name: "Friends" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("tab", { name: "Colleagues" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Clans" })).toBeVisible();

    await page.getByPlaceholder("Search friends, colleagues, clans…").fill("Feed Author");
    await page.getByRole("link", { name: /Feed Author/i }).first().click();

    await expect(page).toHaveURL(/\/chat\?dm=/, { timeout: 20_000 });
    await page.getByPlaceholder("Write a message…").fill(dmText);
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("log", { name: "Chat messages" })).toContainText(dmText);

    await page.reload();
    await expect(page.getByRole("log", { name: "Chat messages" })).toContainText(dmText);
  });
});
