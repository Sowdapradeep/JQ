import { expect, test } from "@playwright/test";
import { signInTo } from "./helpers";

// Day 6: the owner found "Sign out" in the account menu did nothing (the menu closed before the
// form inside it could submit), and a signed-in person was still shown the sign-in card.
test("sign out from the account menu, and the sign-in page skips people already signed in", async ({ page }, testInfo) => {
  const name = `Leaver ${testInfo.project.name}`;
  await signInTo(page, name, "/notifications");

  // Already signed in: /sign-in moves on to where they were heading.
  await page.goto("/sign-in?next=/notifications");
  await expect(page).toHaveURL(/\/notifications$/);

  const menu = page.getByRole("button", { name: `Account menu for ${name}` }).filter({ visible: true });
  await menu.click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(menu).toHaveCount(0);

  // Really signed out: a private page asks to sign in.
  await page.goto("/notifications");
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByRole("button", { name: "Continue with GitHub" })).toBeVisible();
});
