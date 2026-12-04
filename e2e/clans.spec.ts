import { expect, test } from "@playwright/test";
import { finishOnboardingIfAsked, postProblem, signInTo } from "./helpers";

test("create a Clan, approve a join request, and the Member leaves", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const run = testInfo.project.name;
  const name = `Bus Fixers ${run}`;

  // Signed-out visitors are sent to sign in, then land on the form.
  await page.goto("/clans/new");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fclans%2Fnew$/);
  await page.getByLabel("Test sign-in (development only)").fill(`Owner ${run}`);
  await page.getByRole("button", { name: "Test sign-in" }).click();
  await finishOnboardingIfAsked(page);
  await expect(page).toHaveURL(/\/clans\/new$/);

  // A too-short name is refused with what was typed kept.
  await page.getByLabel("Clan name").fill("Ab");
  await page.getByLabel("What is the Clan about? (optional)").fill("We fix the college bus timings.");
  await page.getByRole("button", { name: "Create Clan" }).click();
  await expect(page.getByText("Name needs at least 3 characters.")).toBeVisible();
  await expect(page.getByLabel("What is the Clan about? (optional)")).toHaveValue("We fix the college bus timings.");

  await page.getByLabel("Clan name").fill(name);
  await page.getByLabel("Problem domain (optional)").fill("Transport");
  await page.getByRole("button", { name: "Create Clan" }).click();
  await expect(page).toHaveURL(/\/clans\/bus-fixers-/);
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("You own this Clan.")).toBeVisible();
  await expect(page.getByText("1 person · Owner:")).toBeVisible();
  const clanPath = new URL(page.url()).pathname;

  // The Owner uploads the Clan's picture.
  const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await page.getByText("Change picture").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: pixel });
  await expect(page.locator('img[src*="/avatar?v="]').first()).toBeVisible({ timeout: 15_000 });

  // It appears in the Clans list, Top Clans, Trending Clans, and Domain search.
  await page.goto("/clans");
  await expect(page.getByRole("link", { name })).toBeVisible();
  await page.getByRole("navigation", { name: "Clan views" }).getByRole("link", { name: "Top Clans" }).click();
  await expect(page).toHaveURL(/sort=top/);
  await expect(page.getByRole("link", { name })).toBeVisible();
  await page.getByRole("navigation", { name: "Clan views" }).getByRole("link", { name: "Trending Clans" }).click();
  await expect(page).toHaveURL(/sort=trending/);
  await expect(page.getByRole("link", { name })).toBeVisible();
  await page.getByLabel("Filter by domain").fill("Transport");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/domain=Transport/);
  await expect(page.getByRole("link", { name })).toBeVisible();

  // Someone else asks to join.
  await signInTo(page, `Arun ${run}`, clanPath);
  await page.getByRole("button", { name: "Request to join" }).click();
  await expect(page.getByText("Request sent. The Owner will decide.")).toBeVisible();

  // The Owner approves.
  await signInTo(page, `Owner ${run}`, clanPath);
  const requests = page.getByRole("list", { name: "Join requests" });
  await expect(requests.getByText(`Arun ${run}`)).toBeVisible();
  await requests.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("heading", { name: /Join requests/ })).toHaveCount(0);
  const members = page.getByRole("list", { name: "Members" });
  await expect(members.getByText(`Arun ${run}`)).toBeVisible();
  await expect(page.getByText("2 people · Owner:")).toBeVisible();

  // The Member sees they're in, then leaves.
  await signInTo(page, `Arun ${run}`, clanPath);
  await expect(page.getByText("You're a Member.")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Leave Clan" }).click();
  await expect(page.getByRole("button", { name: "Request to join" })).toBeVisible();
  await expect(page.getByText("1 person · Owner:")).toBeVisible();
});

test("Clan creation searches/picks a problem and existing Clan Owner can add another problem", async ({ page }) => {
  test.setTimeout(90_000);
  const ts = Date.now();
  const probA = `Broken streetlights sector ${ts}`;
  const probB = `Overflowing drain lane ${ts}`;

  await signInTo(page, `Clan Builder ${ts}`, "/problems/new");
  await postProblem(page, probA, { tags: "civic" });
  await postProblem(page, probB, { tags: "water" });

  // Pick probA via search while creating a new Clan
  await page.goto("/clans/new");
  await page.getByLabel("Clan name").fill(`Street Fixers ${ts}`);
  await page.getByLabel("Search existing problems").fill(String(ts));
  await page.getByRole("button", { name: new RegExp(probA) }).click();
  await expect(page.getByText("Selected problem")).toBeVisible();
  await page.getByRole("button", { name: "Create Clan" }).click();

  await expect(page).toHaveURL(/\/clans\/street-fixers-/);
  await expect(page.getByText(probA).first()).toBeVisible();

  // Add probB from the existing Clan page using the Add problem statement button
  await page.getByRole("button", { name: "Add problem statement" }).click();
  await page.locator("#clan-add-problem-search").fill(probB);
  await page.getByRole("button", { name: new RegExp(probB) }).click();
  await page.getByRole("button", { name: "Add to Clan" }).click();

  await expect(page.getByText(probB).first()).toBeVisible({ timeout: 20_000 });
});
