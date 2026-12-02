import { expect, test } from "@playwright/test";
import { postProblem, signInTo } from "./helpers";

test.describe("Social Feed section", () => {
  test("appears next to Discover and supports inline reactions and comments", async ({ page }) => {
    const uniqueTitle = `Feed post traffic bottleneck ${Date.now()}`;
    const commentText = `Seeing this same issue every morning ${Date.now()}`;

    await signInTo(page, "Feed Author", "/");

    const navLinks = page.locator("header nav a");
    await expect(navLinks.nth(1)).toHaveText("Discover");
    await expect(navLinks.nth(2)).toHaveText("Feed");
    await expect(navLinks.nth(3)).toHaveText("Problems");

    await navLinks.nth(2).click();
    await expect(page).toHaveURL(/\/feed$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: /community feed/i })).toBeVisible({ timeout: 20_000 });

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
  });
});
