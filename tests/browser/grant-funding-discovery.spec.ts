import { test, expect } from "@playwright/test";

test("Phase 8: funding programme capture, criteria screening and application tracking", async ({ page }) => {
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
  await page.getByLabel("Jurisdiction / country").fill("India");
  await page.getByLabel("Target sector").fill("manufacturing");
  await page.getByLabel("Funding stage").fill("pilot");
  await page.getByRole("button", { name: "Save capital entity" }).click();
  await page.getByRole("button", { name: "Discovery & Matching" }).click();
  await page.getByLabel("Source name *").fill("Official funding portal");
  await page.getByPlaceholder("Country / global").fill("India");
  await page.getByLabel("Source URL *").fill("https://example.org/funding-register");
  await page.getByLabel("Internal use").check();
  await page.getByLabel("Commercial use").check();
  await page.getByRole("button", { name: "Add source for review" }).click();
  await page.getByRole("button", { name: "Review rights" }).click();
  await page.getByRole("button", { name: "Grant & Funding Discovery" }).click();

  await page.getByLabel("Approved source *").selectOption({ label: "Official funding portal · India" });
  await page.getByLabel("Programme name *").fill("Manufacturing Pilot Grant — QA");
  await page.getByLabel("Provider / agency").fill("Example funding agency (test record)");
  await page.getByLabel("Funding type").selectOption("grant");
  await page.getByLabel("Published status").selectOption("open");
  await page.getByLabel("Eligible jurisdictions / countries").fill("India");
  await page.getByLabel("Eligible sectors / domains").fill("manufacturing");
  await page.getByLabel("Eligible startup stages").fill("pilot");
  await page.getByLabel("Official application page *").fill("https://example.org/apply");
  await page.getByLabel("Evidence locator *").fill("OFFICIAL-NOTICE-QA-001");
  await page.getByRole("button", { name: "Save funding programme" }).click();
  await expect(page.locator(".ax-capital-record-list strong").filter({ hasText: "Manufacturing Pilot Grant — QA" })).toBeVisible();

  await page.getByRole("button", { name: "Eligibility Screening" }).click();
  await expect(page.getByText(/Potential fit — review required/)).toBeVisible();

  await page.getByRole("button", { name: "Application Tracker" }).click();
  await page.getByLabel("Programme *").selectOption({ label: "Manufacturing Pilot Grant — QA" });
  await page.getByLabel("Startup / company *").selectOption({ label: "Factory AI Systems" });
  await page.getByLabel("Application status").selectOption("drafting");
  await page.getByLabel("Next action").fill("Prepare technical annex");
  await page.getByRole("button", { name: "Create application tracker" }).click();
  await expect(page.getByText(/Factory AI Systems → Manufacturing Pilot Grant — QA/)).toBeVisible();
});
