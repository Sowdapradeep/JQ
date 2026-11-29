import { expect, test } from "@playwright/test";
import { signInTo, signInVerified } from "./helpers";

test("a verified account posts paid work, assigns it, the assignee submits, and the poster accepts", async ({ page }, testInfo) => {
  test.slow(); // four sign-ins
  const run = testInfo.project.name;
  const title = `Map every broken streetlight in Ward 12 (${run})`;

  // Unverified people can't post.
  await signInTo(page, `Unverified ${run}`, "/treasure-hunt/new");
  await expect(page.getByText("Only verified accounts can post Precious Problems.")).toBeVisible();

  // A verified NGO posts the job.
  await signInVerified(page, `Light Up NGO ${run}`, "/treasure-hunt/new");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("The work, and what “done” looks like").fill("Walk the ward, photograph each broken light and list them with GPS points.");
  await page.getByLabel("Reward").fill("15000");
  await page.getByRole("button", { name: "Post Precious Problem" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("₹15,000")).toBeVisible();
  const path = new URL(page.url()).pathname;

  // A solver applies.
  await signInTo(page, `Anu ${run}`, path);
  await page.getByLabel("Apply for this work").fill("I live in Ward 12 and can finish this in a week.");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page.getByRole("list", { name: "Applications" }).getByText("I live in Ward 12")).toBeVisible();

  // The poster assigns it with a deadline.
  await signInVerified(page, `Light Up NGO ${run}`, path);
  const nextWeek = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  await page.getByLabel("Deadline").fill(nextWeek);
  await page.getByRole("button", { name: `Assign to Anu ${run}` }).click();
  await expect(page.getByText("Assigned", { exact: true })).toBeVisible();

  // The assignee submits the work.
  await signInTo(page, `Anu ${run}`, path);
  await page.getByLabel("Submit your work").fill("All 48 broken lights are mapped; the sheet and photos are linked.");
  await page.getByRole("button", { name: "Submit work" }).click();
  await expect(page.getByText("Waiting for the poster")).toBeVisible();

  // The poster accepts: the job is completed.
  await signInVerified(page, `Light Up NGO ${run}`, path);
  await page.getByRole("button", { name: "Accept the work" }).click();
  await expect(page.getByText("Completed", { exact: true })).toBeVisible();
});
