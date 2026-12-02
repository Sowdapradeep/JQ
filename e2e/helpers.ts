import { expect, type Page } from "@playwright/test";

/** Signs in with the test-only form and lands on `path`, finishing onboarding on the way if this account is new. */
export async function signInTo(page: Page, name: string, path = "/profile") {
  await page.context().clearCookies();
  await page.goto(`/sign-in?next=${encodeURIComponent(path)}`);
  await page.getByLabel("Test sign-in (development only)").fill(name);
  await page.getByRole("button", { name: "Test sign-in" }).click();
  await finishOnboardingIfAsked(page);
  // Generous: on a cold dev server the first visit to a page compiles it.
  await expect(page).toHaveURL(new RegExp(`${path.replace(/[/]/g, "\\/")}$`), { timeout: 20_000 });
}

/** A brand-new account must complete onboarding first; fill the required fields and carry on. */
export async function finishOnboardingIfAsked(page: Page) {
  await page.waitForURL((u) => !u.pathname.startsWith("/sign-in"));
  if (!new URL(page.url()).pathname.startsWith("/welcome")) return;

  const uniqueHandle = `user_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const fullNameInput = page.getByLabel("Full Name *");
  if (!(await fullNameInput.inputValue()).trim()) await fullNameInput.fill("Test Member");
  await page.getByLabel("Username *").fill(uniqueHandle);
  await page.getByLabel("Phone Number *").fill("+91 98765 43210");
  await page.getByLabel("Email *").fill(`${uniqueHandle}@example.com`);
  await page.getByLabel("Address *").fill("42 Anna Salai");
  await page.getByLabel("City *").fill("Chennai");
  await page.getByLabel("Country *").fill("India");
  await page.getByRole("button", { name: /Next: Profession & Skills/i }).click();

  await page.getByLabel("Current Profession / Status *").fill("Software Engineer");
  await page.getByRole("group", { name: /Your skills/i }).getByText("Web development").click();
  await page.getByRole("group", { name: /Your interests/i }).getByText("Transport").click();
  await page.getByRole("group", { name: "Languages" }).getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/welcome"), { timeout: 20_000 });
}

export async function signOut(page: Page) {
  await page.goto("/profile");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
}

/** Posts a Problem as the signed-in user and returns its path (/problems/<id>). */
export async function postProblem(
  page: Page,
  title: string,
  fields: { description?: string; who?: string; frequency?: string; impact?: string; tags?: string } = {},
) {
  await page.goto("/problems/new");
  await page.getByLabel("Title").fill(title);
  await page
    .getByLabel("Description")
    .fill(fields.description ?? "The water tanker never comes on the day it is promised, so we buy cans.");
  await page.getByLabel("Who experiences it?").fill(fields.who ?? "Families in our street");
  await page.getByLabel("How often?").selectOption(fields.frequency ?? "weekly");
  await page.getByLabel("How big is the impact?").selectOption(fields.impact ?? "high");
  await page.getByRole("textbox", { name: "Tags", exact: true }).fill(fields.tags ?? "water");
  await page.getByRole("button", { name: "Post problem" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 20_000 });
  return new URL(page.url()).pathname;
}

/** Signs in a test account that an admin has verified (test mode only), then lands on `path`. */
export async function signInVerified(page: Page, name: string, path = "/profile") {
  const response = await page.request.post("/auth/test-sign-in", { form: { name, next: path, verified: "1" }, maxRedirects: 0 });
  await page.goto(response.headers().location ?? path); // onboarding first for a new account, like the form
  await finishOnboardingIfAsked(page);
  await expect(page).toHaveURL(new RegExp(`${path.replace(/[/]/g, "\/")}$`), { timeout: 20_000 });
}
