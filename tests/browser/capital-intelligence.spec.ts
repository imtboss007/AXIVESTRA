import { test, expect } from "@playwright/test";

test("Capital Intelligence: investor profiles, matching, relationships, ledger and governed discovery", async ({ page }) => {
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
  if ((page.viewportSize()?.width || 1440) <= 720) {
    await page.getByRole("button", { name: "Open menu" }).click();
  }
  await page.locator(".nav-list").getByRole("button", { name: /Capital Intelligence/ }).click();
  await expect(page.getByRole("heading", { name: "Connect investors, funds, opportunities and capital movement." })).toBeVisible();

  await page.getByRole("button", { name: "Investor & Fund Directory" }).click();
  await page.getByLabel("Display / legal name *").fill("Atlas Manufacturing Capital");
  await page.getByLabel("Investor category").fill("Venture Capital");
  await page.getByLabel("Sector mandates").fill("manufacturing, automation");
  await page.getByLabel("Stage mandates").fill("seed, series a");
  await page.getByLabel("Geographies").fill("India");
  await page.getByLabel("Minimum ticket").fill("10000000");
  await page.getByLabel("Maximum ticket").fill("100000000");
  await page.getByRole("button", { name: "Save capital entity" }).click();
  await expect(page.getByText("Atlas Manufacturing Capital", { exact: true })).toBeVisible();

  await page.getByLabel("Profile type").selectOption("startup");
  await page.getByLabel("Display / legal name *").fill("Factory AI Systems");
  await page.getByLabel("Jurisdiction / country").fill("India");
  await page.getByLabel("Target sector").fill("manufacturing");
  await page.getByLabel("Funding stage").fill("seed");
  await page.getByLabel("Funding target").fill("50000000");
  await page.getByRole("button", { name: "Save capital entity" }).click();
  await expect(page.getByText("Factory AI Systems", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(page.getByText("100/100", { exact: true })).toBeVisible();
  await expect(page.getByText(/Sector mandate overlaps/)).toBeVisible();
  await expect(page.getByText(/Target amount falls within stated ticket range/)).toBeVisible();

  await page.getByRole("button", { name: "Relationship Graph" }).click();
  await page.getByLabel("From entity").selectOption({ label: "Atlas Manufacturing Capital" });
  await page.getByLabel("Relationship type").selectOption("invests_in");
  await page.getByLabel("To entity").selectOption({ label: "Factory AI Systems" });
  await page.getByLabel("Evidence URL / document reference").fill("https://example.org/evidence/atlas-factory-ai");
  await page.getByRole("button", { name: "Add relationship" }).click();
  await expect(page.getByText("Atlas Manufacturing Capital → Factory AI Systems", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Capital Ledger" }).click();
  await page.getByLabel("Fund / investor / company").selectOption({ label: "Atlas Manufacturing Capital" });
  await page.getByLabel("Amount").fill("25000000");
  await page.getByLabel("Currency").fill("INR");
  await page.getByLabel("Evidence reference").fill("BANK-REFERENCE-QA-001");
  await page.getByRole("button", { name: "Save capital event" }).click();
  await expect(page.getByText(/₹2,50,00,000.*Atlas Manufacturing Capital/)).toBeVisible();

  await page.getByRole("button", { name: "Discovery & Matching" }).click();
  await page.getByLabel("Source name *").fill("Public investor directory — QA");
  await page.getByPlaceholder("Country / global").fill("Global");
  await page.getByLabel("Source URL *").fill("https://example.org/investors");
  await page.getByLabel("Terms / licence URL").fill("https://example.org/terms");
  await page.getByLabel("Internal use").check();
  await page.getByLabel("Commercial use").check();
  await page.getByRole("button", { name: "Add source for review" }).click();
  await page.getByRole("button", { name: "Review rights" }).click();
  await page.getByLabel("Approved source").selectOption({ label: "Public investor directory — QA · Global" });
  await page.getByLabel("Candidate / investor name *").fill("Northstar Impact Fund");
  await page.getByLabel("Evidence locator *").fill("https://example.org/investors/northstar-impact-fund");
  await page.getByRole("button", { name: "Add candidate" }).click();
  await page.getByRole("button", { name: "Qualify" }).click();
  await page.getByRole("button", { name: "Create investor profile" }).click();
  await expect(page.getByText("Northstar Impact Fund", { exact: true })).toBeVisible();
  await expect(page.getByText(/Created a separate investor entity/)).toBeVisible();

  await expect(page.getByRole("heading", { name: "Find investors, funds and capital providers online" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Search websites for leads" })).toBeVisible();
  await expect(page.getByText(/Search results are unverified leads/)).toBeVisible();
});
