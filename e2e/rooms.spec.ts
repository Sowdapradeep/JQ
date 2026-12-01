import { expect, test, type Browser, type Page } from "@playwright/test";
import { postProblem, signInTo } from "./helpers";

async function sessionFor(browser: Browser, name: string, path: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await signInTo(page, name, path);
  return page;
}

test("a Clan opens a Room for a Problem and two members chat in it live", async ({ page, browser }, testInfo) => {
  test.slow();
  const run = testInfo.project.name;
  const clanName = `Road Crew ${run}`;
  const title = `Pothole on Main Road (${run})`;

  // A member posts a Problem; the Owner creates a Clan and lets them in.
  await signInTo(page, `Arun ${run}`);
  const problemPath = await postProblem(page, title);
  await expect(page.getByText("Open", { exact: true })).toBeVisible();
  await expect(page.getByText("No Clan has picked this up yet.")).toBeVisible();

  await signInTo(page, `Owner ${run}`, "/clans/new");
  await page.getByLabel("Clan name").fill(clanName);
  await page.getByRole("button", { name: "Create Clan" }).click();
  await expect(page.getByRole("heading", { name: clanName })).toBeVisible();
  const clanPath = new URL(page.url()).pathname;
  // The General room is already there.
  await expect(page.getByRole("list", { name: "Rooms" }).getByText("General", { exact: true })).toBeVisible();

  await signInTo(page, `Arun ${run}`, clanPath);
  await page.getByRole("button", { name: "Request to join" }).click();
  // Wait for the request to be saved before switching accounts, or the navigation cuts it off.
  await expect(page.getByText("Request sent. The Owner will decide.")).toBeVisible();
  await signInTo(page, `Owner ${run}`, clanPath);
  await page.getByRole("list", { name: "Join requests" }).getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("list", { name: "Members" }).getByText(`Arun ${run}`)).toBeVisible();

  // The Owner opens a Room for the Problem from the Problem page.
  await page.goto(problemPath);
  await page.getByLabel("Work on this in your Clan").selectOption({ label: clanName });
  await page.getByRole("button", { name: "Open a Room" }).click();
  await expect(page).toHaveURL(new RegExp(`${clanPath}/rooms/[0-9a-f-]+$`));
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  const roomPath = new URL(page.url()).pathname;

  // The Problem now says Being solved and names the Clan.
  await page.goto(problemPath);
  await expect(page.getByText("Being solved")).toBeVisible();
  await expect(page.getByRole("list", { name: "Clans working on this" }).getByRole("link", { name: clanName })).toBeVisible();
  // One Room per Clan per Problem: this Clan is no longer offered (the Owner may own other Clans from other tests).
  // (Scoped to the open-room picker: the solution form lists the viewer's Clans too.)
  await expect(page.getByLabel("Work on this in your Clan").getByRole("option", { name: clanName })).toHaveCount(0);

  // Two members in the Room at once: what one says, the other sees without reloading.
  const owner = page;
  await owner.goto(roomPath);
  const member = await sessionFor(browser, `Arun ${run}`, roomPath);
  await expect(member.getByText("No messages yet. Say hello.")).toBeVisible();

  await owner.getByRole("textbox", { name: "Message" }).fill("Hello team, let us measure the pothole tomorrow.");
  await owner.getByRole("button", { name: "Send" }).click();
  const memberLog = member.getByRole("log", { name: "Messages" });
  await expect(memberLog.getByText("Hello team, let us measure the pothole tomorrow.")).toBeVisible({ timeout: 10_000 });

  await member.getByRole("textbox", { name: "Message" }).fill("I can bring the tape.");
  await member.getByRole("textbox", { name: "Message" }).press("Enter");
  const ownerLog = owner.getByRole("log", { name: "Messages" });
  await expect(ownerLog.getByText("I can bring the tape.")).toBeVisible({ timeout: 10_000 });
  await expect(ownerLog.getByText(`Arun ${run} ·`)).toBeVisible();

  // A non-member cannot see the Room; a signed-out visitor is sent to sign in.
  const outsider = await sessionFor(browser, `Meena ${run}`, "/profile");
  await outsider.goto(roomPath);
  await expect(outsider.getByText("This page could not be found.")).toBeVisible();
  await outsider.context().clearCookies();
  await outsider.goto(roomPath);
  await expect(outsider).toHaveURL(/\/sign-in\?next=/);
});
