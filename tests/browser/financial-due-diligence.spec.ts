import { test, expect } from "@playwright/test";

test("Phase 12: financial snapshots, derived metrics and evidence-gated due diligence", async ({ page }) => {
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
  await page.getByLabel("Display / legal name *").fill("Phase 12 QA Financial Factory");
  await page.getByLabel("Jurisdiction / country").fill("India");
  await page.getByLabel("Target sector").fill("manufacturing");
  await page.getByLabel("Funding stage").fill("pilot");
  await page.getByRole("button", { name: "Save capital entity" }).click();

  await page.getByRole("button", { name: "Financial & Due Diligence Intelligence", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Financial & Due Diligence Intelligence" })).toBeVisible();
  await page.getByLabel("Period start *").fill("2026-04-01");
  await page.getByLabel("Period end *").fill("2026-09-30");
  await page.getByLabel("Revenue").fill("1000000");
  await page.getByLabel("Cost of goods sold").fill("400000");
  await page.getByLabel("Operating expenses").fill("250000");
  await page.getByLabel("EBITDA").fill("350000");
  await page.getByLabel("Net income").fill("250000");
  await page.getByLabel("Cash balance").fill("1800000");
  await page.getByLabel("Monthly net burn").fill("120000");
  await page.getByLabel("Total debt").fill("300000");
  await page.getByLabel("Total assets").fill("1500000");
  await page.getByLabel("Evidence locator").fill("https://example.test/phase12/financials");
  await page.getByRole("button", { name: "Save financial snapshot" }).click();

  await expect(page.getByText(/Financial snapshot saved/)).toBeVisible();
  await expect(page.getByText("60%", { exact: true })).toBeVisible();
  await expect(page.getByText("15 months", { exact: true })).toBeVisible();
  await expect(page.getByText(/Actual/).first()).toBeVisible();

  await page.getByRole("button", { name: "Due Diligence Register" }).click();
  await page.getByLabel("Request / finding title *").fill("Latest audited financial statements");
  const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await page.getByLabel("Due date").fill(dueDate);
  await page.getByLabel("Evidence locator").fill("https://example.test/phase12/audit-report");
  await page.getByLabel("Notes", { exact: true }).fill("QA record with a supplied evidence locator");
  await page.getByRole("button", { name: "Add diligence item" }).click();

  await expect(page.getByText(/Due-diligence item added/)).toBeVisible();
  await expect(page.getByText("Latest audited financial statements", { exact: true })).toBeVisible();
  const status = page.getByLabel("Status for Latest audited financial statements");
  await status.selectOption("verified");
  await expect(status).toHaveValue("verified");
  await expect(page.getByText("1", { exact: true }).first()).toBeVisible();
});
