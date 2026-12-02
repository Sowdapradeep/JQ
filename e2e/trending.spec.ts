import { expect, test } from "@playwright/test";
import { postProblem, signInTo, signOut } from "./helpers";

// Ordering rules (recency, 7-day cut-off, weights) are covered in src/core/trending.test.ts.
test("the Trending tab ranks the Problem more people faced first", async ({ page }, testInfo) => {
  test.slow(); // four sign-ins and three posts
  // Unique per project and per repeat (--repeat-each), since all runs share one database.
  const run = testInfo.project.name + (testInfo.repeatEachIndex ? ` #${testInfo.repeatEachIndex}` : "");
  const quiet = `Quiet problem (${run})`;
  const mild = `Mild problem (${run})`;
  const busy = `Busy problem (${run})`;

  await signInTo(page, `Poster ${run}`);
  await postProblem(page, quiet);
  const mildPath = await postProblem(page, mild);
  const busyPath = await postProblem(page, busy);

  const face = async (who: string, path: string) => {
    await signOut(page);
    await signInTo(page, `${who} ${run}`, path);
    await page.getByRole("button", { name: "I face this too" }).click();
    await expect(page.getByText("You face this too.")).toBeVisible();
  };
  await face("Asha", mildPath);
  await face("Bala", busyPath);
  await face("Chitra", busyPath);

  await page.goto("/");
  await page.getByRole("navigation", { name: "Feed" }).getByRole("link", { name: "Trending" }).click();
  await expect(page).toHaveURL(/\/trending$/);

  // The list streams in after the URL changes; wait for it before reading the order.
  const cardTitles = page.getByRole("article").getByRole("heading").getByRole("link");
  await expect(cardTitles.filter({ hasText: busy })).toBeVisible();

  // Other tests' Problems share this database, so compare only this run's Problems with each other.
  const titles = await cardTitles.allTextContents();
  expect(titles).toContain(busy);
  expect(titles).toContain(mild);
  expect(titles.indexOf(busy)).toBeLessThan(titles.indexOf(mild));
  expect(titles).not.toContain(quiet); // nobody faced it: no activity
});
