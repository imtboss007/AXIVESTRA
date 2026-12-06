import { test, expect } from "@playwright/test";

test("Phase 13: dated cap table, priced-equity scenario and versioned term sheets", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    localStorage.setItem("axivestra.workspaceMode", "local");
    localStorage.setItem("estateflow.properties", JSON.stringify([]));
    localStorage.setItem("estateflow.contacts", JSON.stringify([]));
    localStorage.setItem("estateflow.whatsappGroups", JSON.stringify([]));
    localStorage.setItem("estateflow.tasks", JSON.stringify([]));
    localStorage.setItem("estateflow.capitalIntelligence", JSON.stringify([]));
  });
  await page.goto("/");
  if ((page.viewportSize()?.width || 1440) <= 720) await page.getByRole("button", { name: "Open menu" }).click();
  await page.locator(".nav-list").getByRole("button", { name: /Capital Intelligence/ }).click();
  await page.getByRole("button", { name: "Investor & Fund Directory" }).click();

  await page.getByLabel("Profile type").selectOption("startup");
  await page.getByLabel("Display / legal name *").fill("Phase 13 QA Cap Table Factory");
  await page.getByLabel("Jurisdiction / country").fill("India");
  await page.getByLabel("Target sector").fill("manufacturing");
  await page.getByLabel("Funding stage").fill("seed");
  await page.getByRole("button", { name: "Save capital entity" }).click();

  await page.getByLabel("Profile type").selectOption("investor");
  await page.getByLabel("Display / legal name *").fill("Phase 13 QA New Fund");
  await page.getByRole("button", { name: "Save capital entity" }).click();

  await page.getByRole("button", { name: "Cap Table & Term-Sheet Tools", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Cap Table & Term-Sheet Tools" })).toBeVisible();
  await page.getByLabel("As-of date *").fill("2026-12-01");
  await page.getByLabel("Currency *").fill("INR");
  await page.getByLabel("Snapshot evidence locator").fill("https://example.test/phase13/register");
  await page.getByRole("button", { name: "Create cap table snapshot" }).click();
  await expect(page.getByText(/Cap table snapshot created/)).toBeVisible();

  await page.getByLabel("Holder name *").fill("Founder One");
  await page.getByLabel("Share count *").fill("600000");
  await page.getByRole("button", { name: "Add shareholding" }).click();
  await page.getByLabel("Holder name *").fill("Founder Two");
  await page.getByLabel("Share count *").fill("200000");
  await page.getByRole("button", { name: "Add shareholding" }).click();
  await page.getByLabel("Holder name *").fill("ESOP Reserve");
  await page.getByLabel("Holder type *").selectOption("option_pool");
  await page.getByLabel("Security type *").selectOption("option_pool");
  await page.getByLabel("Share count *").fill("100000");
  await page.getByRole("button", { name: "Add shareholding" }).click();

  await expect(page.getByText("900,000", { exact: true })).toBeVisible();
  await expect(page.getByText("66.67% ownership", { exact: false })).toBeVisible();

  await page.getByRole("button", { name: "Round Scenario" }).click();
  await page.getByLabel("New investor name *").fill("Phase 13 QA New Investor");
  await page.getByLabel("Pre-money valuation *").fill("90000000");
  await page.getByLabel("Investment amount *").fill("10000000");
  await page.getByRole("button", { name: "Save round scenario" }).click();
  await expect(page.getByText(/Illustrative priced-equity scenario saved/)).toBeVisible();
  await expect(page.getByText("10.00%", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Term Sheets" }).click();
  await page.getByLabel("Investor / fund").selectOption({ label: "Phase 13 QA New Fund" });
  await page.getByLabel("Term sheet title *").fill("QA Seed Priced Equity Draft");
  await page.getByLabel("Investment amount").fill("10000000");
  await page.getByLabel("Pre-money valuation").fill("90000000");
  await page.getByLabel("Evidence locator").fill("https://example.test/phase13/term-sheet");
  await page.getByRole("button", { name: "Save term-sheet revision" }).click();
  await expect(page.getByText(/Term-sheet record saved as revision 1/)).toBeVisible();
  await expect(page.getByText("QA Seed Priced Equity Draft · Rev 1", { exact: true })).toBeVisible();
  await expect(page.getByText("No legal document or signature was generated", { exact: false })).toHaveCount(0);
});
