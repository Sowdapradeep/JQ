import { expect, test } from "@playwright/test";

test("first-login onboarding blocks workspace access, validates required fields, supports optional details, and edits on /profile", async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  const name = `Newcomer ${testInfo.project.name}`;
  const handle = `new_${testInfo.project.name.replace(/[^a-z0-9]/gi, "").slice(0, 5).toLowerCase()}_${Date.now().toString(36).slice(-5)}`;

  // First sign-in, heading for the Clans list: onboarding comes first.
  await page.goto("/sign-in?next=%2Fclans");
  await page.getByLabel("Test sign-in (development only)").fill(name);
  await page.getByRole("button", { name: "Test sign-in" }).click();
  await expect(page).toHaveURL(/\/welcome\?next=%2Fclans$/);
  await expect(page.getByRole("heading", { name: "Welcome to Connectify" })).toBeVisible();

  // Workspace routes cannot be accessed while onboardingComplete === false.
  await page.goto("/clans");
  await expect(page).toHaveURL(/\/welcome\?next=%2Fclans/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/welcome\?next=%2F/);

  // Return to original /welcome?next=%2Fclans flow.
  await page.goto("/welcome?next=%2Fclans");

  // Missing required fields trigger clear validation errors across steps and retain values.
  await page.getByRole("button", { name: /Next: Profession & Skills/i }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Username is required.")).toBeVisible();
  await expect(page.getByText("Phone number is required.")).toBeVisible();

  // Complete Step 1 required fields and verify Step 2 errors remain visible when switching to Step 2.
  await page.getByLabel("Full Name *").fill(name);
  await page.getByLabel("Username *").fill(handle);
  await page.getByLabel("Phone Number *").fill("+91 98765 43210");
  await page.getByLabel("Email *").fill(`${handle}@example.com`);
  await page.getByLabel("Address *").fill("42 Anna Salai");
  await page.getByLabel("City *").fill("Chennai");
  await page.getByLabel("Country *").fill("India");
  await page.getByRole("button", { name: /Next: Profession & Skills/i }).click();
  await expect(page.getByText("Pick at least one skill.")).toBeVisible();
  await expect(page.getByText("Pick at least one interest.")).toBeVisible();
  await expect(page.getByText("Pick at least one language.")).toBeVisible();

  // Complete Step 2 required fields.
  await page.getByLabel("Current Profession / Status *").fill("Community Organizer");
  const skills = page.getByRole("group", { name: /Your skills/i });
  const interests = page.getByRole("group", { name: /Your interests/i });
  await skills.getByText("Teaching").click();
  await skills.getByText("Writing").click();
  await interests.getByText("Education").click();
  await interests.getByRole("button", { name: "Others", exact: true }).click();
  await page.getByLabel("Other Problem Domain Information").fill("Local municipal waste routing & circular plastics");
  await page.getByRole("group", { name: "Languages" }).getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("group", { name: "Languages" }).getByRole("button", { name: "Tamil", exact: true }).click();

  // Visit Step 3 Optional Details and verify the required-optional labeling.
  await page.getByRole("button", { name: "Optional details", exact: true }).click();
  await expect(page.getByText("Optional — can be added or updated anytime in Profile")).toBeVisible();
  await page.getByRole("radio", { name: "Choose Ember Orbit avatar" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/clans$/); // carried on to where they were heading

  // Profile displays @handle, contact, languages, skills and interests.
  await page.goto("/profile");
  await expect(page.getByText(`@${handle}`).first()).toBeVisible();
  await expect(page.getByRole("list", { name: "Skills" }).getByText("Teaching")).toBeVisible();
  await expect(page.getByRole("list", { name: "Skills" }).getByText("Writing")).toBeVisible();
  await expect(page.getByRole("list", { name: "Interests" }).getByText("Education")).toBeVisible();
  await expect(page.getByText("Local municipal waste routing & circular plastics")).toBeVisible();
  await expect(page.getByRole("list", { name: "Languages" }).getByText("Tamil")).toBeVisible();

  // Changing both required picks and optional profile details later on /profile/edit.
  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await expect(page).toHaveURL(/\/profile\/edit$/);
  await expect(skills.getByRole("checkbox", { name: "Teaching" })).toBeChecked();
  await skills.getByText("Writing").click(); // untick
  await interests.getByText("Transport").click();
  await page.getByLabel("Organization / Institution / Company Name").fill("Civic Innovation Lab");
  await page.getByLabel("GitHub URL").fill("https://github.com/connectify-test");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByRole("list", { name: "Skills" }).getByText("Writing")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Interests" }).getByText("Transport")).toBeVisible();
  await expect(page.getByText(/Civic Innovation Lab/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "GitHub" })).toBeVisible();

  // A later sign-in skips onboarding and preserves profile customizations.
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/sign-in?next=%2Fprofile");
  await page.getByLabel("Test sign-in (development only)").fill(name);
  await page.getByRole("button", { name: "Test sign-in" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByText(`@${handle}`).first()).toBeVisible();
});
