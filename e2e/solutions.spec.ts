import { expect, test } from "@playwright/test";
import { postProblem, signInTo } from "./helpers";

test("someone proposes a solution, becomes a Survivor, and a person who faces the problem stars it", async ({ page }, testInfo) => {
  test.slow(); // three sign-ins
  const run = testInfo.project.name;
  const title = `Streetlights off on the lake road (${run})`;

  await signInTo(page, `Poster ${run}`);
  const path = await postProblem(page, title);

  // A solver proposes a fix; a too-short one is refused with the text kept.
  await signInTo(page, `Solver ${run}`, path);
  await page.getByLabel("Propose a solution").fill("Call them");
  await page.getByRole("button", { name: "Propose solution" }).click();
  await expect(page.getByText(/Describe the solution in at least/)).toBeVisible();
  await page.getByLabel("Propose a solution").fill("We filed the complaint number 4471 with the ward office and the lights were fixed in a week.");
  // Files picked in the form upload as soon as the solution is saved.
  await page.getByLabel(/^Files \(optional\)/).setInputFiles({ name: "complaint.txt", mimeType: "text/plain", buffer: Buffer.from("Complaint 4471") });
  await page.getByRole("button", { name: "Propose solution" }).click();
  await expect(page.getByRole("heading", { name: "1 solution" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Solutions" }).getByRole("link", { name: "complaint.txt" })).toBeVisible({ timeout: 15_000 });
  const survivors = page.getByRole("list", { name: "Survivors" });
  await expect(survivors.getByText(`Solver ${run}`)).toBeVisible();
  // You can't star your own solution.
  await expect(page.getByRole("list", { name: "Solutions" }).getByText("You or your Clan proposed this")).toBeVisible();

  // Someone who faces the problem stars it: a "faced" star.
  await signInTo(page, `Facer ${run}`, path);
  await page.getByRole("button", { name: "I face this too" }).click();
  await expect(page.getByText("You face this too.")).toBeVisible();
  const solutions = page.getByRole("list", { name: "Solutions" });
  await solutions.getByRole("button", { name: "Star" }).click();
  await expect(solutions.getByRole("button", { name: "Starred" })).toBeVisible();
  // Progress toward Solved: 1 of the 3 stars needed from people who face it, none of the 15 from others.
  await expect(solutions.getByText("Solved when: 1/3 people who face it · 0/15 others")).toBeVisible();
});
