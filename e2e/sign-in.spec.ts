import { expect, test } from "@playwright/test";
import { finishOnboardingIfAsked } from "./helpers";

test("signed-out visitors are sent to sign-in from their profile", async ({ page }) => {
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fprofile$/);
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with GitHub" })).toBeVisible();
});

test("after signing in you land where you were heading, and can sign out", async ({ page }, testInfo) => {
  const name = `Priya ${testInfo.project.name}`;
  await page.goto("/");
  await page.getByRole("link", { name: "Post a problem" }).click();
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fproblems%2Fnew$/);

  await page.getByLabel("Test sign-in (development only)").fill(name);
  await page.getByRole("button", { name: "Test sign-in" }).click();
  // A first sign-in stops at onboarding, then carries on to where you were heading.
  await expect(page).toHaveURL(/\/welcome\?next=%2Fproblems%2Fnew$/);
  await finishOnboardingIfAsked(page);
  await expect(page).toHaveURL(/\/problems\/new$/);

  await page.getByRole("button", { name: `Account menu for ${name}` }).click();
  await page.getByRole("menuitem", { name: "My profile" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/profile");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fprofile$/);
});

test("a sign-in link pointing to another website goes to the profile instead", async ({ page }, testInfo) => {
  await page.goto("/sign-in?next=//evil.example.com");
  await page.getByLabel("Test sign-in (development only)").fill(`Safe ${testInfo.project.name}`);
  await page.getByRole("button", { name: "Test sign-in" }).click();
  await finishOnboardingIfAsked(page);
  await expect(page).toHaveURL(/localhost:3100\/profile$/);
});

test("a forged test cookie with a real-looking user id does not sign anyone in", async ({ page, context }) => {
  await context.addCookies([
    { name: "cx_test_auth", value: "3f1c9e2a-0000-4000-8000-000000000000", url: "http://localhost:3100" },
  ]);
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fprofile$/);
});
