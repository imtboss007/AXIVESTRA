import { test, expect } from "@playwright/test";

async function addCapitalEntity(page, type, name) {
  await page.getByRole("button", { name: "Investor & Fund Directory" }).click();
  await page.getByLabel("Profile type").selectOption(type);
  await page.getByLabel("Display / legal name *").fill(name);
  await page.getByLabel("Jurisdiction / country").fill("India");
  await page.getByRole("button", { name: "Save capital entity" }).click();
  await expect(page.getByText(/Saved a new capital entity/)).toBeVisible();
}

test("Phase 15: fund, LP commitments, capital calls, payments, distributions and NAV", async ({ page }) => {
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

  await addCapitalEntity(page, "fund", "Phase 15 QA Fund I");
  await addCapitalEntity(page, "company", "Phase 15 QA General Partner");
  await addCapitalEntity(page, "investor", "Phase 15 QA Limited Partner");

  await page.getByRole("button", { name: "LP/GP & VC Operations", exact: true }).click();
  await page.getByRole("button", { name: "Fund Setup", exact: true }).click();
  await page.getByLabel("Canonical fund entity *").selectOption({ label: "Phase 15 QA Fund I" });
  await page.getByLabel("General partner / manager *").selectOption({ label: "Phase 15 QA General Partner · Company" });
  await page.getByLabel("Target fund size *").fill("100000000");
  await page.getByLabel("Currency *").fill("INR");
  await page.getByLabel("Vintage year *").fill("2026");
  await page.getByLabel("Fund lifecycle *").selectOption("investing");
  await page.getByLabel("First close date").fill("2026-01-15");
  await page.getByLabel("Investment period end").fill("2030-01-15");
  await page.getByLabel("Fund term end").fill("2036-01-15");
  await page.getByLabel("Fund mandate / formation evidence").fill("qa:fund-agreement");
  await page.getByRole("button", { name: "Save fund operations profile" }).click();
  await expect(page.getByText(/Fund operations profile saved/)).toBeVisible();

  await page.getByRole("button", { name: "LP Commitments", exact: true }).click();
  await page.getByLabel("LP / investor entity *").selectOption({ label: "Phase 15 QA Limited Partner · Investor" });
  await page.getByLabel("Commitment amount *").fill("50000000");
  await page.getByLabel("Currency *").fill("INR");
  await page.getByLabel("Commitment date *").fill("2026-02-01");
  await page.getByLabel("Status *").selectOption("draft");
  await page.getByLabel("Subscription / commitment evidence").fill("qa:subscription");
  await page.getByRole("button", { name: "Save LP commitment" }).click();
  await expect(page.getByText(/LP commitment saved/)).toBeVisible();
  await page.getByRole("button", { name: "Mark committed" }).click();
  await expect(page.getByText(/marked committed and linked/i)).toBeVisible();

  await page.getByRole("button", { name: "Capital Calls", exact: true }).click();
  await page.getByLabel("Committed LP allocation *").selectOption({ index: 1 });
  await page.getByLabel("Call reference *").fill("CALL-2026-01");
  await page.getByLabel("Call amount *").fill("20000000");
  await page.getByLabel("Issue date *").fill("2026-03-01");
  await page.getByLabel("Due date *").fill("2026-03-30");
  await page.getByLabel("Status *").selectOption("draft");
  await page.getByLabel("Call notice / evidence locator").fill("qa:call-notice");
  await page.getByRole("button", { name: "Save capital call" }).click();
  await expect(page.getByText(/Capital-call record saved/)).toBeVisible();
  await page.getByRole("button", { name: "Issue call" }).click();
  await expect(page.getByText(/marked issued/i)).toBeVisible();
  await page.getByRole("button", { name: "Record receipt" }).click();
  await page.getByLabel("Receipt amount *").fill("12000000");
  await page.getByLabel("Payment date *").fill("2026-03-20");
  await page.getByLabel("Bank / remittance evidence *").fill("qa:bank-receipt");
  await page.getByRole("button", { name: "Record paid-in receipt" }).click();
  await expect(page.getByText(/Paid-in receipt recorded/)).toBeVisible();

  await page.getByRole("button", { name: "Distributions", exact: true }).click();
  await page.getByLabel("LP commitment *").selectOption({ index: 1 });
  await page.getByLabel("Distribution amount *").fill("3000000");
  await page.getByLabel("Currency *").fill("INR");
  await page.getByLabel("Distribution date *").fill("2026-04-01");
  await page.getByLabel("Status *").selectOption("approved");
  await page.getByLabel("Payment / bank evidence locator").fill("qa:distribution-payment");
  await page.getByRole("button", { name: "Save distribution" }).click();
  await expect(page.getByText(/Distribution record saved/)).toBeVisible();
  await page.getByRole("button", { name: "Mark paid" }).click();
  await expect(page.getByText(/Distribution marked paid/i)).toBeVisible();

  await page.getByRole("button", { name: "Fund NAV", exact: true }).click();
  await page.getByLabel("Fund NAV amount *").fill("18000000");
  await page.getByLabel("Currency *").fill("INR");
  await page.getByLabel("Valuation date *").fill("2026-06-30");
  await page.getByLabel("Valuation basis *").selectOption("manager_reported");
  await page.getByLabel("NAV statement / valuation evidence *").fill("qa:nav-report");
  await page.getByRole("button", { name: "Save NAV snapshot" }).click();
  await expect(page.getByText(/Fund NAV snapshot saved/)).toBeVisible();

  await page.getByRole("button", { name: "Fund Overview", exact: true }).click();
  const vcOperations = page.getByRole("region", { name: "LP GP and venture capital operations" });
  await expect(vcOperations.locator(".ax-capital-kpis article").nth(2)).toContainText("1,20,00,000");
  await expect(vcOperations.locator(".ax-capital-kpis article").nth(3)).toContainText("DPI 0.25x");
  await expect(vcOperations.locator(".ax-capital-kpis article").nth(5)).toContainText("RVPI 1.50x");
  await expect(vcOperations.locator(".ax-capital-kpis article").nth(6)).toContainText("1.75x");
});
