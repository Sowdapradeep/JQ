import { expect, test, type Browser, type Page } from "@playwright/test";
import { signInTo } from "./helpers";

async function sessionFor(browser: Browser, name: string, path: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await signInTo(page, name, path);
  return page;
}

/** Owner creates a Clan, Arun joins; returns the General room's path. */
async function clanWithRoom(page: Page, run: string, clanName: string): Promise<{ roomPath: string; clanPath: string }> {
  await signInTo(page, `Owner ${run}`, "/clans/new");
  await page.getByLabel("Clan name").fill(clanName);
  await page.getByRole("button", { name: "Create Clan" }).click();
  await expect(page.getByRole("heading", { name: clanName })).toBeVisible();
  const clanPath = new URL(page.url()).pathname;

  await signInTo(page, `Arun ${run}`, clanPath);
  await page.getByRole("button", { name: "Request to join" }).click();
  // Wait for the request to be saved before switching accounts, or the navigation cuts it off.
  await expect(page.getByText("Request sent. The Owner will decide.")).toBeVisible();
  await signInTo(page, `Owner ${run}`, clanPath);
  await page.getByRole("list", { name: "Join requests" }).getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("list", { name: "Members" }).getByText(`Arun ${run}`)).toBeVisible();

  await page.getByRole("list", { name: "Rooms" }).getByRole("link", { name: /General/ }).click();
  await expect(page).toHaveURL(/\/rooms\/[0-9a-f-]+$/);
  return { roomPath: new URL(page.url()).pathname, clanPath };
}

test("members run a task board together, live", async ({ page, browser }, testInfo) => {
  test.slow();
  const run = testInfo.project.name;
  const { roomPath } = await clanWithRoom(page, run, `Task Makers ${run}`);
  const owner = page;
  await owner.getByRole("navigation", { name: "Room sections" }).getByRole("link", { name: "Tasks" }).click();
  await expect(owner).toHaveURL(new RegExp(`${roomPath}/tasks$`));
  const member = await sessionFor(browser, `Arun ${run}`, `${roomPath}/tasks`);

  // The Owner adds a task for Arun; Arun sees it appear without reloading.
  await owner.getByLabel("New task").fill("Measure the pothole");
  await owner.getByLabel("Assign to").selectOption({ label: `Arun ${run}` });
  await owner.getByRole("button", { name: "Add task" }).click();
  const ownerTodo = owner.getByRole("list", { name: "To Do" });
  await expect(ownerTodo.getByText("Measure the pothole")).toBeVisible();
  await expect(ownerTodo.getByText(`Assigned to Arun ${run}`)).toBeVisible();
  const memberTodo = member.getByRole("list", { name: "To Do" });
  await expect(memberTodo.getByText("Measure the pothole")).toBeVisible({ timeout: 10_000 });

  // Arun moves it forward twice and back once; the Owner's board follows.
  await member.getByRole("button", { name: 'Move "Measure the pothole" forward' }).click();
  await expect(member.getByRole("list", { name: "Doing" }).getByText("Measure the pothole")).toBeVisible();
  await member.getByRole("button", { name: 'Move "Measure the pothole" forward' }).click();
  await expect(member.getByRole("list", { name: "Done" }).getByText("Measure the pothole")).toBeVisible();
  await member.getByRole("button", { name: 'Move "Measure the pothole" back' }).click();
  await expect(member.getByRole("list", { name: "Doing" }).getByText("Measure the pothole")).toBeVisible();
  await expect(owner.getByRole("list", { name: "Doing" }).getByText("Measure the pothole")).toBeVisible({ timeout: 10_000 });

  // Editing and an empty title.
  await owner.getByRole("button", { name: 'Edit "Measure the pothole"' }).click();
  await owner.getByLabel("Title").fill("   ");
  await owner.getByRole("button", { name: "Save" }).click();
  await expect(owner.getByText("Give the task a title.")).toBeVisible();
  await owner.getByLabel("Title").fill("Measure the pothole depth");
  await owner.getByRole("button", { name: "Save" }).click();
  await expect(owner.getByText("Measure the pothole depth")).toBeVisible();

  // Delete, and a non-member sees nothing.
  owner.once("dialog", (d) => d.accept());
  await owner.getByRole("button", { name: 'Delete "Measure the pothole depth"' }).click();
  await expect(owner.getByText("Measure the pothole depth")).toHaveCount(0);
  const outsider = await sessionFor(browser, `Meena ${run}`, "/profile");
  await outsider.goto(`${roomPath}/tasks`);
  await expect(outsider.getByText("This page could not be found.")).toBeVisible();
});

test("members share files in a Room; outsiders cannot download them", async ({ page, browser }, testInfo) => {
  test.slow();
  const run = testInfo.project.name;
  const { roomPath } = await clanWithRoom(page, run, `File Sharers ${run}`);
  const filesPath = `${roomPath}/files`;
  await page.goto(filesPath);
  await expect(page.getByText("No files yet.")).toBeVisible();

  // Wrong type is refused with a clear message.
  await page.getByLabel("Share a file").setInputFiles({ name: "tool.exe", mimeType: "application/x-msdownload", buffer: Buffer.from("MZ") });
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByText("Only images, PDFs, text, CSV and Office documents can be shared.")).toBeVisible();

  // A text file goes up and is listed with its size and uploader.
  const content = `Survey notes for ${run}\nPothole is 40cm wide.\n`;
  await page.getByLabel("Share a file").setInputFiles({ name: "survey notes.txt", mimeType: "text/plain", buffer: Buffer.from(content) });
  await page.getByRole("button", { name: "Upload" }).click();
  const files = page.getByRole("list", { name: "Files" });
  const link = files.getByRole("link", { name: "survey notes.txt" });
  await expect(link).toBeVisible();
  await expect(files.getByText(`Owner ${run}`)).toBeVisible();
  const href = (await link.getAttribute("href"))!;

  // A member downloads the exact bytes; an outsider gets 404; signed out gets sent to sign in.
  const member = await sessionFor(browser, `Arun ${run}`, filesPath);
  const download = await member.request.get(href);
  expect(download.status()).toBe(200);
  expect(await download.text()).toBe(content);
  expect(download.headers()["content-disposition"]).toContain("survey notes.txt");
  const outsider = await sessionFor(browser, `Meena ${run}`, "/profile");
  expect((await outsider.request.get(href)).status()).toBe(404);
  await outsider.context().clearCookies();
  const anon = await outsider.request.get(href, { maxRedirects: 0 });
  expect([302, 307, 401]).toContain(anon.status());

  // Arun cannot delete the Owner's file; the Owner can.
  await expect(member.getByRole("button", { name: 'Delete "survey notes.txt"' })).toHaveCount(0);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: 'Delete "survey notes.txt"' }).click();
  await expect(page.getByText("No files yet.")).toBeVisible();
  expect((await member.request.get(href)).status()).toBe(404);
});
