import { test, expect } from "@playwright/test";

test("Phase 11: manual fundraising pipeline, activity history and follow-up tracking", async ({ page }) => {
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
  await page.getByLabel("Display / legal name *").fill("CRM QA Manufacturing Fund");
  await page.getByLabel("Sector mandates").fill("manufacturing");
  await page.getByLabel("Geographies").fill("India");
  await page.getByRole("button", { name: "Save capital entity" }).click();

  await page.getByLabel("Profile type").selectOption("startup");
  await page.getByLabel("Display / legal name *").fill("CRM QA Factory Systems");
  await page.getByLabel("Jurisdiction / country").fill("India");
  await page.getByLabel("Target sector").fill("manufacturing");
  await page.getByLabel("Funding stage").fill("pilot");
  await page.getByRole("button", { name: "Save capital entity" }).click();

  await page.getByRole("button", { name: "Fundraising CRM" }).click();
  await page.getByLabel("Startup / company *").selectOption({ label: "CRM QA Factory Systems" });
  await page.getByLabel("Investor / fund *").selectOption({ label: "CRM QA Manufacturing Fund" });
  await page.getByLabel("Target ask amount").fill("25000000");
  await page.getByLabel("Currency").fill("INR");
  await page.getByLabel("Investor contact name").fill("QA Contact");
  await page.getByLabel("Contact role").fill("Investment Partner");
  await page.getByRole("button", { name: "Save pipeline record" }).click();

  await expect(page.getByText(/Fundraising pipeline record saved/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Interaction timeline" })).toBeVisible();
  await expect(page.getByText("No timeline entries yet.", { exact: false })).toBeVisible();

  const followUp = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await page.getByLabel("Subject *").fill("Introductory investor call");
  await page.getByLabel("Interaction summary *").fill("Founder manually logged a first discussion; investor requested a product brief.");
  await page.getByLabel("Outcome / response").fill("Product brief requested");
  await page.getByLabel("Next action").fill("Prepare and review product brief");
  await page.getByLabel("Follow-up date").fill(followUp);
  await page.getByRole("button", { name: "Save activity record" }).click();

  await expect(page.getByText(/Activity logged manually/)).toBeVisible();
  await expect(page.getByText("Introductory investor call", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Follow-ups" }).click();
  await expect(page.getByText("Prepare and review product brief", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Pipeline", exact: true }).click();
  await page.getByLabel(/Change stage for CRM QA Factory Systems and CRM QA Manufacturing Fund/).selectOption("meeting_scheduled");
  await expect(page.getByText(/Pipeline stage updated and recorded/)).toBeVisible();
  await page.getByRole("button", { name: "Activity Log" }).click();
  await expect(page.getByText("Pipeline stage changed", { exact: true })).toBeVisible();
});
