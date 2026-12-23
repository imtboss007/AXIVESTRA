import { test, expect } from "@playwright/test";

async function openPrimaryNavigation(page, mobile) {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Understand assets, capital and exposure/i })).toBeVisible();
  if (mobile) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Open menu" }).click();
  }
  return page.getByRole("navigation", { name: "Primary workspace navigation" });
}

async function openSharedModuleRecord(page, mobile, moduleName = "Sharing Property") {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Understand assets, capital and exposure/i })).toBeVisible();
  if (mobile) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Open menu" }).click();
  }
  const moduleDirectory = page.locator(".ax-sidebar-modules");
  if (!(await moduleDirectory.evaluate(element => element.open))) await moduleDirectory.locator(":scope > summary").click();
  const modules = page.getByRole("navigation", { name: "Asset workspaces" });
  await expect(modules.getByRole("button", { name: moduleName })).toBeVisible();
  await modules.getByRole("button", { name: moduleName }).click();
  await page.getByRole("button", { name: "New record" }).click();
  return page.getByRole("dialog", { name: "Add property record" });
}

for (const mobile of [false, true]) {
  const mode = mobile ? "mobile" : "desktop";
  test(`${mode}: Synopsis Creator is a separate workspace with source-bound AI actions`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== (mobile ? "mobile-chromium" : "desktop-chromium"), "Run in the matching browser project.");
    const nav = await openPrimaryNavigation(page, mobile);
    await nav.getByRole("button", { name: "Synopsis Creator" }).click();
    await expect(page.getByRole("heading", { name: "Synopsis Creator", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Document intelligence & synopsis", level: 2 })).toBeVisible();
    await expect(page.getByRole("button", { name: "AI deep review" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Create combined synopsis · fast" })).toBeDisabled();
    await expect(page.getByText(/Add documents above to activate source selection and analysis/)).toBeVisible();
  });

  test(`${mode}: GPS/map controls are present in the shared module record editor`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== (mobile ? "mobile-chromium" : "desktop-chromium"), "Run in the matching browser project.");
    const dialog = await openSharedModuleRecord(page, mobile);
    await expect(dialog.getByTestId("module-gps-capture")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Use current GPS" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Choose on map" })).toBeVisible();
    await dialog.getByRole("button", { name: "Open map & choose address" }).click();
    await expect(dialog.locator(".ax-record-map")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Precise GPS" })).toBeVisible();
    await dialog.getByRole("button", { name: "Close map" }).first().click();
  });

  test(`${mode}: Work Assignment Directory opens the existing task workflow`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== (mobile ? "mobile-chromium" : "desktop-chromium"), "Run in the matching browser project.");
    const nav = await openPrimaryNavigation(page, mobile);
    await nav.getByRole("button", { name: "Work Assignment Directory" }).click();
    await expect(page.getByRole("heading", { name: "Work Assignment Directory", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Know exactly what was assigned/ })).toBeVisible();
    await page.locator(".ax-work-directory__hero").getByRole("button", { name: "New assignment" }).click();
    const dialog = page.getByRole("dialog", { name: "Schedule a one-time task" });
    await expect(dialog.getByLabel(/Assigned to \(person's name\)/)).toBeVisible();
    await expect(dialog.getByLabel("AXIVESTRA module")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Save task" })).toBeVisible();
  });
}
