import { expect, test } from "@playwright/test";

test("switching to Tamil translates page headings, descriptions, buttons, search, and footer", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/clans");

  const picker = page.getByRole("combobox", { name: "Language / மொழி / भाषा" });
  await picker.selectOption("ta");

  // Navbar, hero headline, description, CTA button, search placeholder & button, and footer translate.
  await expect(page.getByText("உங்கள்").first()).toBeVisible();
  await expect(page.getByText("குழுவைக்").first()).toBeVisible();
  await expect(page.getByText("குழுவை உருவாக்கு").first()).toBeVisible();
  await expect(page.getByPlaceholder("பெயர் அல்லது செயலின் மூலம் குழுக்களைத் தேடுங்கள்")).toBeVisible();
  await expect(page.getByRole("button", { name: "தேடு" })).toBeVisible();
  await expect(page.getByText("உண்மையான பிரச்சனைகள், இணைந்து தீர்க்கலாம்.")).toBeVisible();

  // Switching to Problems keeps Tamil active across navigation.
  await page.goto("/problems");
  await expect(page.getByText("பகிரப்பட்ட").first()).toBeVisible();
  await expect(page.getByText("பிரச்சனைகள்.").first()).toBeVisible();

  // Switch back to English cleanly.
  await page.getByRole("combobox", { name: "Language / மொழி / भाषा" }).selectOption("en");
  await expect(page.getByText("shared").first()).toBeVisible();
});
