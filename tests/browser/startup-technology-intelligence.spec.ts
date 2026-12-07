import { test, expect } from "@playwright/test";

test("Phase 7: startup dossiers, technology catalogue and evidence-linked assessments", async ({ page }) => {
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
  await page.getByLabel("Display / legal name *").fill("Factory AI Systems");
  await page.getByRole("button", { name: "Save capital entity" }).click();
  await page.getByRole("button", { name: "Startup & Technology Intelligence" }).click();

  await page.getByLabel("Startup / company *").selectOption({ label: "Factory AI Systems" });
  await page.getByLabel("Problem being addressed").fill("Manual inspection variation");
  await page.getByLabel("Solution approach").fill("Machine vision-assisted inspection");
  await page.getByLabel("Product / service").fill("Factory inspection platform");
  await page.getByLabel("Evidence locator *").fill("FOUNDER-INTERVIEW-2026-12-05");
  await page.getByRole("button", { name: "Save startup dossier" }).click();
  await expect(page.locator(".ax-capital-record-list article").filter({ hasText: "Factory AI Systems" }).first()).toBeVisible();

  await page.getByRole("button", { name: "Technology Catalogue" }).click();
  await page.getByLabel("Technology / system name *").fill("Industrial Machine Vision");
  await page.getByLabel("Technology domain *").fill("Industrial AI");
  await page.getByLabel("Technology Readiness Level (TRL) *").selectOption("6");
  await page.getByLabel("Evidence locator *").fill("TECHNICAL-REPORT-001");
  await page.getByRole("button", { name: "Save technology profile" }).click();
  await expect(page.getByText("Industrial Machine Vision", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Technology Assessments" }).click();
  await page.getByLabel("Startup / company *").selectOption({ label: "Factory AI Systems" });
  await page.getByLabel("Technology *").selectOption({ label: "Industrial Machine Vision · TRL 6" });
  await page.getByLabel("Relationship *").selectOption("develops");
  await page.getByLabel("Evidence locator *").fill("PILOT-REPORT-001");
  await page.getByRole("button", { name: "Save assessment" }).click();
  await expect(page.getByText("Factory AI Systems → Industrial Machine Vision", { exact: true })).toBeVisible();
  await expect(page.getByText(/internal reviewer checked the supplied locator/)).toBeVisible();
});
