import { expect, test } from "@playwright/test";
import { postProblem, signInTo } from "./helpers";

test("a person's profile opens, shows their problems, and can be followed", async ({ page }, testInfo) => {
  const run = testInfo.project.name;
  const title = `Library closes too early (${run})`;
  await signInTo(page, `Poster ${run}`);
  await postProblem(page, title);
  // My own profile links to my public page, which lists what I posted.
  await page.goto("/profile");
  await page.getByRole("link", { name: "My problems and public profile" }).click();
  await expect(page).toHaveURL(/\/people\/[0-9a-f-]+$/);
  const profilePath = new URL(page.url()).pathname;
  await expect(page.getByRole("link", { name: title })).toBeVisible();

  // Someone else opens it (it used to crash) and follows.
  await signInTo(page, `Follower ${run}`, profilePath);
  await expect(page.getByRole("heading", { name: `Poster ${run}` })).toBeVisible();
  await page.getByRole("button", { name: "Follow", exact: true }).click();
  await expect(page.getByRole("button", { name: /Following|Unfollow/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: /Following|Unfollow/ })).toBeVisible();
});
