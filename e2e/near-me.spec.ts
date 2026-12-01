import { expect, test } from "@playwright/test";
import { signInTo } from "./helpers";

test("choose a place and see the problems that affect people there; the choice is remembered", async ({ page }, testInfo) => {
  test.slow();
  const run = testInfo.project.name;
  await signInTo(page, `Local ${run}`);
  const chennai = `Chennai bus stop flooded (${run})`;
  const kenya = `Nairobi water rationing (${run})`;
  for (const [title, place] of [[chennai, "chennai"], [kenya, "nairobi"]] as const) {
    await page.goto("/problems/new");
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Description").fill("This happens every week and nobody fixes it, so people lose time and money.");
    await page.getByLabel("Who experiences it?").fill("People who live here");
    await page.getByLabel("How often?").selectOption("weekly");
    await page.getByLabel("How big is the impact?").selectOption("high");
    await page.getByText("In one city or area").click();
    await page.getByLabel("Which city or area?").selectOption(place);
    await page.getByRole("textbox", { name: "Tags", exact: true }).fill("local");
    await page.getByRole("button", { name: "Post problem" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 20_000 });
  }

  await page.goto("/");
  await page.getByRole("combobox", { name: "Problems in" }).first().selectOption("chennai");
  await expect(page).toHaveURL(/\?in=chennai/, { timeout: 20_000 });
  const latest = page.locator("#latest");
  await expect(latest.getByRole("link", { name: chennai })).toBeVisible();
  await expect(latest.getByRole("link", { name: kenya })).toHaveCount(0);
  await expect(latest.getByText("Problems in Chennai, and ones across all of India.")).toBeVisible();

  // Remembered on the other feeds without ?in= in the address.
  await page.goto("/validated");
  await expect(page.getByRole("combobox", { name: "Problems in" })).toHaveValue("chennai");

  // Back to anywhere.
  await page.goto("/");
  await page.locator("#latest").getByRole("combobox", { name: "Problems in" }).selectOption("");
  // Wait for the new list: the address changes first, then the list (slower on a busy test machine).
  await expect(page).toHaveURL(/\?in=$/, { timeout: 20_000 });
  await expect(page.locator("#latest").getByRole("link", { name: kenya })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("#latest").getByText("Problems in Chennai, and ones across all of India.")).toHaveCount(0);
});
