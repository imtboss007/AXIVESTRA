import { test, expect } from "@playwright/test";

test("Phase 10: founder fundraising readiness remains evidence-linked and draftable", async ({ page }) => {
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
  await page.getByLabel("Display / legal name *").fill("Founder Readiness QA Company");
  await page.getByLabel("Target sector").fill("manufacturing");
  await page.getByLabel("Funding stage").fill("pilot");
  await page.getByRole("button", { name: "Save capital entity" }).click();

  await page.getByRole("button", { name: "Founder Fundraising Readiness" }).click();
  await page.getByLabel("Registered legal name").fill("Founder Readiness QA Company Private Limited");
  await page.getByLabel("Jurisdiction and incorporation status").fill("India; private limited; test record");
  await page.getByLabel("Founder ownership and cap-table summary").fill("Founder-owned; detailed cap table to be added");
  await page.getByLabel("Evidence locator *").first().fill("QA-COMPANY-IDENTITY-001");
  await page.getByRole("button", { name: "Save founder readiness" }).click();

  await expect(page.getByText("Founder readiness profile saved in Capital Intelligence.", { exact: false })).toBeVisible();
  await expect(page.getByText("Status: In progress", { exact: true })).toBeVisible();
  await expect(page.locator(".ax-capital-record-list strong").filter({ hasText: "Founder Readiness QA Company" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Record human review" })).toBeDisabled();
});
