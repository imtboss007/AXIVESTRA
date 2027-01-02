import { test, expect } from "@playwright/test";

const sampleRecord = {
  id: "ax-lgd-integration-record",
  title: "LGD jurisdiction test property",
  module: "Property Sale",
  location: "Bengaluru, Karnataka",
  value: "125000000",
  status: "Active",
  contact: "A. Rao",
  primaryContactId: "",
  targetDeadline: "",
  nextFollowUpDate: "",
  nextAction: "Verify administrative jurisdiction",
  notes: "LGD integration acceptance fixture.",
  createdAt: "2027-01-01T08:00:00.000Z",
  surveyNumber: "BBMP-LGD-01",
  ownershipDetails: "Single owner",
  areaValue: "8400",
  areaUnit: "sq ft",
  dimensions: "",
  ratePerUnit: "",
  moduleData: {}
};

const apiBase = "https://mchittineni.github.io/india-village-finder/api/v1";

const fixtures: Record<string, unknown> = {
  "/index.json": {
    api_version: "v1",
    generated_at: "2027-01-01T00:00:00Z",
    licence: { name: "Government Open Data License - India" },
    attribution: "Local Government Directory (LGD), Ministry of Panchayati Raj, Government of India.",
    counts: { states: 1, districts: 1, subdistricts: 1, villages: 1, pincodes: 1 },
    states: [{ code: 29, slug: "karnataka", name: "Karnataka", counts: { districts: 1, subdistricts: 1, villages: 1 } }]
  },
  "/states/karnataka.json": {
    code: 29, slug: "karnataka", name: "Karnataka", subdistrict_type: "taluk",
    source: { date: "2026-12-01", generated_at: "2027-01-01T00:00:00Z" },
    districts: [{ code: 572, name: "Bengaluru Urban", village_count: 1, url: apiBase + "/districts/572.json" }]
  },
  "/districts/572.json": {
    code: 572, name: "Bengaluru Urban", subdistrict_type: "taluk",
    state: { code: 29, slug: "karnataka", name: "Karnataka" },
    subdistricts: [{ code: 582, name: "Bengaluru North", village_count: 1, url: apiBase + "/subdistricts/582.json" }]
  },
  "/subdistricts/582.json": {
    code: 582, name: "Bengaluru North", type: "taluk",
    district: { code: 572, name: "Bengaluru Urban" },
    state: { code: 29, slug: "karnataka", name: "Karnataka" },
    villages: [{
      code: 7001, name: "Sample Village", native_name: "ಮಾದರಿ ಗ್ರಾಮ",
      native_source: "authoritative", category: "rural", pincode: "560001", lat: null, lon: null
    }]
  },
  "/pincodes/560001.json": {
    pincode: "560001",
    villages: [{
      code: 7001, name: "Sample Village", native_name: "ಮಾದರಿ ಗ್ರಾಮ",
      subdistrict: { code: 582, name: "Bengaluru North", type: "taluk" },
      district: { code: 572, name: "Bengaluru Urban" },
      state: { code: 29, slug: "karnataka", name: "Karnataka" }
    }]
  }
};

test("AXIVESTRA attaches LGD jurisdiction without changing the typed address or GPS point", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile-chromium";
  test.skip(!mobile && testInfo.project.name !== "desktop-chromium", "LGD integration acceptance runs on desktop and mobile Chromium.");

  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 });
  await page.route("https://mchittineni.github.io/india-village-finder/api/v1/**", async route => {
    const path = new URL(route.request().url()).pathname.split("/api/v1").pop() || "/";
    const payload = fixtures[path];
    if (!payload) {
      await route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ message: "Not found" }) });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(payload)
    });
  });
  await page.addInitScript(record => {
    localStorage.setItem("estateflow.properties", JSON.stringify([record]));
  }, sampleRecord);
  await page.goto("/");
  await expect(page.locator(".app-shell.ax-modern-shell")).toBeVisible();

  if (mobile) await page.getByRole("button", { name: "Open menu" }).click();
  const directory = page.locator(".ax-sidebar-modules");
  if (!(await directory.evaluate(element => element.open))) await directory.locator(":scope > summary").click();
  await page.getByRole("navigation", { name: "Asset workspaces" }).getByRole("button", { name: "Property Sale" }).click();

  const record = page.locator(".ax-module-record-row").filter({ hasText: sampleRecord.title });
  await expect(record).toBeVisible();
  await record.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(page.locator(".ax-property-wizard")).toBeVisible();
  await page.getByRole("button", { name: "Choose on map" }).click();

  const showLookup = page.getByRole("button", { name: "Find by village / PIN" });
  await expect(showLookup).toBeVisible();
  await showLookup.click();
  await expect(page.getByLabel("State / union territory")).toBeVisible();
  await page.getByLabel("State / union territory").selectOption("karnataka");

  // Target the cascade controls directly. The label locator was not resolving
  // consistently in the wizard on desktop/mobile, although the controls render.
  const cascadeSelects = page.locator(".ax-lgd-lookup__cascade select");
  await expect(cascadeSelects).toHaveCount(3);
  const districtSelect = cascadeSelects.nth(1);
  await expect(districtSelect).toBeEnabled();
  await expect(districtSelect.locator('option[value="572"]')).toHaveCount(1);
  await districtSelect.selectOption("572");

  const subdistrictSelect = cascadeSelects.nth(2);
  await expect(subdistrictSelect).toBeEnabled();
  await expect(subdistrictSelect.locator('option[value="582"]')).toHaveCount(1);
  await subdistrictSelect.selectOption("582");
  await page.getByLabel("Village / locality search").fill("Sample");
  const villageOption = page.getByRole("option", { name: /Sample Village/ });
  await expect(villageOption).toBeVisible();
  await villageOption.click();
  await page.getByRole("button", { name: "Attach selected village and LGD codes" }).click();
  await expect(page.getByText("Jurisdiction attached to this record", { exact: true })).toBeVisible();
  await expect(page.getByText("Sample Village, Bengaluru North, Bengaluru Urban, Karnataka")).toBeVisible();

  await page.getByRole("button", { name: "Close map" }).click();
  const wizardNext = page.locator(".ax-property-wizard .ax-property-wizard-next");
  for (let step = 0; step < 4; step += 1) {
    await expect(wizardNext).toBeVisible();
    await wizardNext.click();
  }
  await expect(page.getByTestId("property-form-step-title")).toHaveText("Next steps & save");
  await wizardNext.click();

  await expect(page.locator(".ax-property-wizard")).toHaveCount(0);
  const saved = await page.evaluate(id => {
    const records = JSON.parse(localStorage.getItem("estateflow.properties") || "[]");
    return records.find((item: { id?: string }) => item.id === id) || null;
  }, sampleRecord.id);
  expect(saved).not.toBeNull();
  expect(saved.location).toBe("Bengaluru, Karnataka");
  expect(saved.moduleData.__lgdJurisdiction).toBe("Sample Village, Bengaluru North, Bengaluru Urban, Karnataka");
  expect(saved.moduleData.__lgdCodes).toBe("29 / 572 / 582 / 7001");
  expect(saved.moduleData.__lgdVillageCode).toBe("7001");
  expect(saved.moduleData.__lgdDataGeneratedAt).toBe("2027-01-01T00:00:00Z");
  expect(saved.moduleData.__gpsLatitude).toBeUndefined();
  expect(saved.moduleData.__gpsLongitude).toBeUndefined();
});
