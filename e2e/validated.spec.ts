import { expect, test } from "@playwright/test";
import { signInTo } from "./helpers";


// Edge cases of the thresholds live in the core tests (src/core/validation.test.ts).
// This walks the real journey once with the default settings: 10 people, 3 of them writing.
test("a Problem that 10 people face, 3 with written experiences, is Validated", async ({ page }, testInfo) => {
  test.setTimeout(180_000); // eleven sign-ins, each loading full pages
  const run = testInfo.project.name;
  const title = `Pothole outside the school gate (${run})`;

  await signInTo(page, `Parent ${run}`, "/problems/new");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Description").fill("A deep pothole by the school gate fills with water and children fall in.");
  await page.getByLabel("Who experiences it?").fill("Parents and school children");
  await page.getByLabel("How often?").selectOption("daily");
  await page.getByLabel("How big is the impact?").selectOption("high");
  await page.getByRole("textbox", { name: "Tags", exact: true }).fill("roads, schools");
  await page.getByRole("button", { name: "Post problem" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  const problemPath = new URL(page.url()).pathname;

  for (let i = 1; i <= 10; i++) {
    await signInTo(page, `Neighbour ${i} ${run}`, problemPath);
    if (i <= 3) await page.getByLabel("Your experience (optional)").fill(`My child slipped there too (${i}).`);
    await page.getByRole("button", { name: "I face this too" }).click();
    await expect(page.getByRole("heading", { name: i === 1 ? "1 person faces this" : `${i} people face this` })).toBeVisible();
    // Not Validated until the tenth person.
    await expect(page.getByText("✓ Validated", { exact: true })).toHaveCount(i < 10 ? 0 : 1);
  }

  // It shows in the Validated tab with its badge, and the tab explains the rule.
  await page.goto("/");
  await page.getByRole("navigation", { name: "Feed" }).getByRole("link", { name: "Validated" }).click();
  await expect(page).toHaveURL(/\/validated$/);
  await expect(
    page.getByText("Problems that at least 10 people face, with at least 3 of them sharing their experience."),
  ).toBeVisible();
  const card = page.getByRole("article").filter({ has: page.getByRole("link", { name: title }) });
  await expect(card.getByText("10 people face this")).toBeVisible();
  await expect(card.getByText("✓ Validated", { exact: true })).toBeVisible();

  // Undo drops it out of the Validated tab again.
  await page.goto(problemPath);
  await page.getByRole("button", { name: "Undo “I face this too”" }).click();
  await expect(page.getByRole("heading", { name: "9 people face this" })).toBeVisible();
  await page.goto("/validated");
  await expect(page.getByRole("link", { name: title })).toHaveCount(0);
});
