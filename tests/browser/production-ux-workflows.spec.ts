import { test, expect } from "@playwright/test";

const savedProperty = (id: string, title: string, location: string) => ({
  id, title, module: "Property Sale", location, value: "12000000", status: "Active",
  contact: "", primaryContactId: "", targetDeadline: "", nextFollowUpDate: "",
  nextAction: "", notes: "", createdAt: "2026-12-10T09:00:00.000Z",
  surveyNumber: "", ownershipDetails: "", areaValue: "1200", areaUnit: "sq ft",
  dimensions: "", ratePerUnit: "", moduleData: {}
});

async function openModule(page, mobile: boolean, name: string) {
  if (mobile) await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("navigation", { name: "Asset workspaces" }).getByRole("button", { name }).click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
}

test("desktop and mobile: recently viewed workspaces are recorded and reopen the real workspace", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile-chromium";
  test.skip(!mobile && testInfo.project.name !== "desktop-chromium", "Production recents run on desktop and mobile Chromium.");
  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 });
  await page.goto("/");
  await openModule(page, mobile, "Property Sale");
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("estateflow.recentSections") || "[]"))).toContain("Property Sale");

  await page.reload();
  const recent = page.getByTestId("recent-workspace-Property Sale");
  await expect(recent).toBeVisible();
  await recent.click();
  await expect(page.getByRole("heading", { name: "Property Sale", level: 1 })).toBeVisible();
});

test("desktop and mobile: record entry uses saved-location suggestions and an updating live preview", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile-chromium";
  test.skip(!mobile && testInfo.project.name !== "desktop-chromium", "Production record-entry UX runs on desktop and mobile Chromium.");
  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 });
  await page.addInitScript((record) => {
    localStorage.setItem("estateflow.properties", JSON.stringify([record]));
  }, savedProperty("qa-location-source", "Known Bengaluru asset", "Bengaluru, Karnataka"));
  await page.goto("/");
  await openModule(page, mobile, "Property Sale");
  await page.getByRole("button", { name: "New record" }).click();
  const dialog = page.getByRole("dialog", { name: "Add property record" });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel("Record / deal name *").fill("Live preview acceptance record");
  const location = dialog.getByRole("combobox", { name: "Location / jurisdiction" });
  await location.fill("beng");
  const suggestion = dialog.getByRole("option", { name: /Bengaluru, Karnataka/ });
  await expect(suggestion).toBeVisible();
  await suggestion.click();
  await expect(location).toHaveValue("Bengaluru, Karnataka");

  const preview = dialog.locator(".ax-property-live-preview");
  await expect(preview).toBeVisible();
  await expect(preview).toContainText("Live preview acceptance record");
  await expect(preview).toContainText("Property Sale");
  await expect(preview).toContainText("Bengaluru, Karnataka");
  await expect(preview).toContainText("Not entered");

  const amount = dialog.locator('[data-wizard-step="overview"] input[aria-label="Amount in Indian rupees"]');
  await amount.fill("2 crore");
  await expect(preview).not.toContainText("Not entered");
  await expect(preview).toContainText(/2\s*Cr/i);
});

test("desktop and mobile: global production search matches accents and forgiving whitespace", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile-chromium";
  test.skip(!mobile && testInfo.project.name !== "desktop-chromium", "Production search runs on desktop and mobile Chromium.");
  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 });
  await page.addInitScript((records) => {
    localStorage.setItem("estateflow.properties", JSON.stringify(records));
  }, [
    savedProperty("qa-cafe", "Café Office", "Bengaluru"),
    savedProperty("qa-warehouse", "Warehouse North", "Mysuru")
  ]);
  await page.goto("/");
  if (mobile) {
    // The compact mobile header exposes the Universal Command palette instead
    // of the desktop-only inline search input.
    await page.getByRole("button", { name: "Open universal search and command palette" }).click();
    const palette = page.getByRole("dialog", { name: "Universal search and command palette" });
    const search = palette.getByPlaceholder("Search properties, people, tasks, documents or commands…");
    await search.fill("  cafe  ");
    await expect(palette.getByRole("button", { name: /Café Office/ })).toBeVisible();
    await expect(palette.getByRole("button", { name: /Warehouse North/ })).toHaveCount(0);
  } else {
    const search = page.getByRole("searchbox", { name: "Search workspaces and records" });
    await search.fill("  cafe  ");
    await openModule(page, mobile, "Property Sale");
    await expect(page.locator(".ax-module-record-card h3", { hasText: "Café Office" })).toBeVisible();
    await expect(page.locator(".ax-module-record-card h3", { hasText: "Warehouse North" })).toHaveCount(0);
  }
});
