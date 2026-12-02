import { expect, test } from "@playwright/test";
import { signInTo as signIn, signOut } from "./helpers";

test("post a Problem, see it in Latest, and only the author can edit or delete it", async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  const run = testInfo.project.name;
  const title = `Bus timings are wrong (${run})`;

  await signIn(page, `Author ${run}`);
  await page.goto("/");
  await page.getByRole("link", { name: "Post a problem" }).click();
  await expect(page).toHaveURL(/\/problems\/new$/);

  // A failed submit shows every error and keeps what the person already picked.
  await page.getByLabel("How often?").selectOption("weekly");
  await page.getByLabel("How big is the impact?").selectOption("high");
  await page.getByRole("button", { name: "Post problem" }).click();
  await expect(page.getByText("Title needs at least 5 characters.")).toBeVisible();
  await expect(page.getByText("Add at least one tag.")).toBeVisible();
  await expect(page.getByLabel("How often?")).toHaveValue("weekly");
  await expect(page.getByLabel("How big is the impact?")).toHaveValue("high");

  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Description").fill("The college bus app shows old timings, so students miss the bus.");
  await page.getByLabel("Who experiences it?").fill("College students");
  await page.getByRole("textbox", { name: "Tags", exact: true }).fill("Transport, students");
  await page.getByRole("button", { name: "Post problem" }).click();

  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  // Only what's on screen: Next.js keeps the previous page (Latest, already refreshed) hidden for Back.
  await expect(page.getByText("#transport").filter({ visible: true })).toBeVisible();
  await expect(page.getByText("Your problem is live.")).toBeVisible();
  await expect(page).toHaveURL(/\/problems\/[0-9a-f-]+$/); // the "just posted" marker leaves the address
  const problemUrl = page.url();

  await page.goto("/");
  await expect(page.getByRole("link", { name: title })).toBeVisible();

  // The Problems nav section lists newly posted problems immediately and includes Trending as an option.
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Problems" }).click();
  await expect(page).toHaveURL(/\/problems$/);
  await expect(page.getByRole("link", { name: title })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Feed" }).getByRole("link", { name: "Trending" })).toBeVisible();

  // Someone else can read it but cannot edit it.
  await signOut(page);
  await signIn(page, `Reader ${run}`);
  await page.goto(problemUrl);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit problem" })).toHaveCount(0);
  await page.goto(`${problemUrl}/edit`);
  await expect(page.getByText("This page could not be found.")).toBeVisible();

  // Signed-out visitors can read it too.
  await signOut(page);
  await page.goto(problemUrl);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  // The author edits, then deletes it.
  await signIn(page, `Author ${run}`);
  await page.goto(problemUrl);
  await page.getByRole("link", { name: "Edit problem" }).click();
  await page.getByLabel("Title").fill(`${title} — updated`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: `${title} — updated` })).toBeVisible();

  await page.getByRole("link", { name: "Edit problem" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete problem" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: `${title} — updated` })).toHaveCount(0);
});

test("signed-out visitors who try to post are sent to sign-in", async ({ page }) => {
  await page.goto("/problems/new");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fproblems%2Fnew$/);
});
