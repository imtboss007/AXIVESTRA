import { test, expect } from "@playwright/test";

test("Phase 9: advanced investor matching, restrictions, evidence coverage and saved decisions", async ({ page }) => {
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

  await page.getByLabel("Profile type").selectOption("investor");
  await page.getByLabel("Display / legal name *").fill("Industrial Growth Fund");
  await page.getByLabel("Sector mandates").fill("manufacturing");
  await page.getByLabel("Stage mandates").fill("seed");
  await page.getByLabel("Geographies").fill("India");
  await page.getByLabel("Minimum ticket").fill("10000000");
  await page.getByLabel("Maximum ticket").fill("100000000");
  await page.getByLabel("Evidence locator").fill("INVESTOR-DOC-001");
  await page.getByRole("button", { name: "Save capital entity" }).click();

  await page.getByLabel("Profile type").selectOption("startup");
  await page.getByLabel("Display / legal name *").fill("Factory Vision");
  await page.getByLabel("Jurisdiction / country").fill("India");
  await page.getByLabel("Jurisdiction / country").fill("India");
  await page.getByLabel("Target sector").fill("manufacturing");
  await page.getByLabel("Funding stage").fill("seed");
  await page.getByLabel("Funding target").fill("50000000");
  await page.getByLabel("Evidence locator").fill("STARTUP-DOC-001");
  await page.getByRole("button", { name: "Save capital entity" }).click();

  await page.getByRole("button", { name: "Advanced Investor Matching" }).click();
  await expect(page.locator(".ax-capital-record-list strong").filter({ hasText: "Industrial Growth Fund" })).toBeVisible();
  await expect(page.getByText("96/100", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Shortlist" }).click();
  await expect(page.getByText(/Match decision saved/)).toBeVisible();

  await page.getByRole("button", { name: "Investor Criteria" }).click();
  await page.getByLabel("Investor / fund *").selectOption({ label: "Industrial Growth Fund" });
  await page.getByLabel("Excluded sectors").fill("manufacturing");
  await page.getByRole("button", { name: "Save advanced matching profile" }).click();
  await page.getByRole("button", { name: "Ranked Matches" }).click();
  await expect(page.getByText(/Excluded by investor restriction/)).toBeVisible();
  await expect(page.getByText("100/100", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Match Decisions" }).click();
  await expect(page.getByText(/Industrial Growth Fund → Factory Vision/)).toBeVisible();
  await expect(page.getByText(/Shortlisted/)).toBeVisible();
});
