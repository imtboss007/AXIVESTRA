import { test, expect } from "@playwright/test";

async function openSharingProperty(page, mobile) {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Understand assets, capital and exposure/i })).toBeVisible();
  if (mobile) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Open menu" }).click();
  }
  const moduleNavigation = page.getByRole("navigation", { name: "Asset workspaces" });
  await expect(moduleNavigation).toBeVisible();
  await moduleNavigation.getByRole("button", { name: "Sharing Property" }).click();
  await expect(page.getByRole("heading", { name: "Property Sharing", exact: true, level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "New record" }).click();
  return page.getByRole("dialog", { name: "Add property record" });
}

test("desktop: property record editor uses five steps, preserves form values and avoids duplicate contacts/groups", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Desktop property form wizard acceptance.");
  await page.addInitScript(() => {
    localStorage.setItem("estateflow.whatsappGroups", JSON.stringify([{
      id: "qa-wa-group-1",
      jid: "120363000000000000@g.us",
      name: "QA Deal Group"
    }]));
  });
  const dialog = await openSharingProperty(page, false);
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Record overview");
  await expect(dialog.getByRole("navigation", { name: "Record form steps" }).getByRole("button")).toHaveCount(5);
  await dialog.getByLabel("Record / deal name *").fill("Wizard acceptance record");
  await dialog.getByRole("button", { name: "Continue to People" }).click();
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("People & relationships");
  await expect(dialog.getByText("Follow-up contacts (multiple people)")).toBeVisible();
  await expect(dialog.getByRole("searchbox", { name: "Search contacts for Follow-up contacts (multiple people)" })).toBeVisible();
  await expect(dialog.getByRole("group", { name: "Follow-up contacts (multiple people) results" })).toBeVisible();
  const groupLinks = dialog.locator(".ax-record-group-links");
  await expect(groupLinks).toHaveCount(1);
  const primaryGroup = groupLinks.locator(".ax-record-group-links__set").first().getByRole("checkbox", { name: "QA Deal Group" });
  await expect(primaryGroup).toBeVisible();
  await primaryGroup.check();
  await expect(primaryGroup).toBeChecked();
  await dialog.getByRole("button", { name: "Continue to Property" }).click();
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Property & collateral");
  await expect(dialog.getByLabel("Reference / external ID")).toBeVisible();
  const emptyCollateral = dialog.getByText(/No saved property records are available to link yet/);
  const collateralPicker = dialog.locator(".ax-associated-property-picker");
  expect(await emptyCollateral.count() + await collateralPicker.count()).toBeGreaterThan(0);
  await dialog.getByRole("button", { name: "Continue to Terms" }).click();
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Valuation & module terms");
  await expect(dialog.getByText("Ownership & transfer")).toBeVisible();
  await expect(dialog.getByText("Mortgage & loan")).toBeVisible();
  await dialog.getByText("Mortgage & loan").click();
  await expect(dialog.getByLabel("Mortgage type")).toBeVisible();
  await dialog.getByRole("button", { name: "Continue to Review" }).click();
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Next steps & save");
  await expect(dialog.getByRole("button", { name: "Save record" })).toBeVisible();
  await dialog.getByRole("button", { name: "Back to Terms" }).click();
  await dialog.getByRole("button", { name: "Back to Property" }).click();
  await dialog.getByRole("button", { name: "Back to People" }).click();
  await dialog.getByRole("button", { name: "Back to Overview" }).click();
  await expect(dialog.getByLabel("Record / deal name *")).toHaveValue("Wizard acceptance record");
});

test("mobile: property record editor keeps progress and actions visible and removes empty collateral list box", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "Mobile property form wizard acceptance.");
  const dialog = await openSharingProperty(page, true);
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Record overview");
  await expect(dialog.getByRole("navigation", { name: "Record form steps" })).toBeVisible();
  await dialog.getByLabel("Record / deal name *").fill("Mobile wizard record");
  await dialog.getByRole("button", { name: "Continue to People" }).tap();
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("People & relationships");
  await dialog.getByRole("button", { name: "Continue to Property" }).tap();
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Property & collateral");
  await dialog.getByRole("button", { name: "Continue to Terms" }).tap();
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Valuation & module terms");
  const undersized = await dialog.locator(".ax-property-wizard-head button,.ax-property-wizard-actions button").evaluateAll(elements => elements.map(element => {
    const rect = element.getBoundingClientRect();
    return { label: element.textContent?.trim(), width: rect.width, height: rect.height };
  }).filter(target => target.width < 44 || target.height < 44));
  expect(undersized).toEqual([]);
  await dialog.getByRole("button", { name: "Continue to Review" }).tap();
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Next steps & save");
  await expect(dialog.getByRole("button", { name: "Save record" })).toBeVisible();
});


test("mobile: module fields show live completion and can be reduced to blanks without losing values", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "Mobile data-entry technique acceptance.");
  const dialog = await openSharingProperty(page, true);
  await dialog.getByLabel("Record / deal name *").fill("Technique acceptance record");
  await dialog.getByRole("button", { name: "Continue to People" }).tap();
  await dialog.getByRole("button", { name: "Continue to Property" }).tap();
  await dialog.getByRole("button", { name: "Continue to Terms" }).tap();
  const tools = dialog.getByTestId("module-field-tools");
  await expect(tools).toBeVisible();
  await expect(tools.getByText(/0 \/ \d+ fields complete/)).toBeVisible();
  const ownershipGroup = dialog.locator(".ax-sharing-field-groups details").first();
  await expect(ownershipGroup).toHaveJSProperty("open", true);
  await dialog.getByLabel("Property type").selectOption("House");
  await expect(tools.getByText(/1 \/ \d+ fields complete/)).toBeVisible();

  await tools.getByRole("button", { name: /Show blank fields only/ }).tap();
  await expect(dialog.getByLabel("Property type")).toHaveCount(0);
  await tools.getByRole("button", { name: "Show all fields" }).tap();
  await expect(dialog.getByLabel("Property type")).toHaveValue("House");
  await expect(dialog.locator('[data-field-complete="true"]')).toHaveCount(1);
});

test("desktop: required-field shortcut focuses a required field when the selected module has one", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Desktop required-field shortcut acceptance.");
  const dialog = await openSharingProperty(page, false);
  await dialog.getByLabel("Record / deal name *").fill("Required-field acceptance record");
  await dialog.getByRole("button", { name: "Continue to People" }).click();
  await dialog.getByRole("button", { name: "Continue to Property" }).click();
  await dialog.getByRole("button", { name: "Continue to Terms" }).click();
  const tools = dialog.getByTestId("module-field-tools");
  const jump = tools.getByRole("button", { name: "Jump to next required field" });
  if (await jump.count()) {
    await jump.click();
    await expect(dialog.locator("[data-field-key] :focus")).toHaveCount(1);
  } else {
    await expect(tools.getByText(/All module-specific details are optional/)).toBeVisible();
  }
});

test("mobile: module sections show the first relevant group and preserve fields when collapsed", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "Mobile progressive-disclosure acceptance.");
  const dialog = await openSharingProperty(page, true);
  await dialog.getByLabel("Business module").selectOption("Property Loans");
  await dialog.getByRole("button", { name: "Continue to People" }).tap();
  await dialog.getByRole("button", { name: "Continue to Property" }).tap();
  const borrower = dialog.getByRole("textbox", { name: "Borrower / applicant" });
  await expect(borrower).toBeVisible();
  await borrower.fill("Progressive disclosure preservation check");
  await dialog.getByRole("button", { name: "Continue to Terms" }).tap();

  const groups = dialog.locator(".ax-module-field-groups details");
  await expect(groups.first()).toHaveJSProperty("open", true);
  const fieldKeys = await dialog.locator(".ax-module-field-groups [data-field-key]").evaluateAll(elements => {
    const keys = elements.map(element => element.getAttribute("data-field-key"));
    return { count: keys.length, unique: new Set(keys).size };
  });
  expect(fieldKeys.count).toBeGreaterThan(0);
  expect(fieldKeys.count).toBe(fieldKeys.unique);

  const loanAmount = dialog.locator('[data-field-key="loanAmount"]').getByRole("textbox", { name: "Amount in Indian rupees" });
  await expect(loanAmount).toBeVisible();
  await loanAmount.fill("2500000");
  // INR values above one lakh are rendered in lakh units, not raw rupees.
  await expect(loanAmount).toHaveValue("25");
  await expect(dialog.locator('[data-field-key="loanAmount"]').getByLabel("Amount unit")).toHaveValue("lakh");
  await groups.first().locator("summary").tap();
  await expect(groups.first()).toHaveJSProperty("open", false);
  await groups.first().locator("summary").tap();
  await expect(loanAmount).toHaveValue("25");
  await expect(dialog.locator('[data-field-key="loanAmount"]').getByLabel("Amount unit")).toHaveValue("lakh");
  await dialog.getByRole("button", { name: "Back to Property" }).tap();
  await expect(borrower).toHaveValue("Progressive disclosure preservation check");
});

 
test("mobile: wizard steps are selectable before the title is entered and optional fields can stay blank", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "Mobile optional-entry wizard acceptance.");
  const dialog = await openSharingProperty(page, true);
  const steps = dialog.getByRole("navigation", { name: "Record form steps" });
  await steps.getByRole("button", { name: "Step 2: People" }).tap();
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("People & relationships");
  await steps.getByRole("button", { name: "Step 3: Property" }).tap();
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Property & collateral");
  await steps.getByRole("button", { name: "Step 4: Terms" }).tap();
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Valuation & module terms");
  await steps.getByRole("button", { name: "Step 5: Review" }).tap();
  await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Next steps & save");
  await steps.getByRole("button", { name: "Step 1: Overview" }).tap();
  await dialog.getByLabel("Record / deal name *").fill("Optional fields acceptance record");
  await steps.getByRole("button", { name: "Step 5: Review" }).tap();
  await dialog.getByRole("button", { name: "Save record" }).tap();
  await expect(dialog).toHaveCount(0);
});


const standardWorkspaces = [
  "Property Sale","Property Loans","JV / JDA / JD","SR Rate Settlement",
  "Agricultural Land","Commercial Land","Sharing Property","Startup","Equity",
  "Unsecured Company Loan","Personal Loan","Housing Loan","House Purchase",
  "Litigation","Fund & Portfolio Management","Investor Relations","Compliance & KYC"
];

test("desktop and mobile: all 17 workspaces open every record creation step", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile-chromium";
  test.skip(!mobile && testInfo.project.name !== "desktop-chromium", "Run on desktop and mobile Chromium only.");
  test.setTimeout(240_000);
  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Understand assets, capital and exposure/i })).toBeVisible();
  await expect(page.locator(".ax-dashboard-portfolio")).toBeVisible();

  const activate = async (locator) => mobile ? locator.tap() : locator.click();

  for (const moduleName of standardWorkspaces) {
    if (mobile) await page.getByRole("button", { name: "Open menu" }).click();
    await activate(page.getByTestId("module-directory-" + moduleName));

    if (moduleName === "Sharing Property") {
      await activate(page.getByRole("button", { name: "New record" }));
    } else {
      await activate(page.getByRole("button", { name: /Create record/ }));
    }

    const dialog = page.getByRole("dialog", { name: "Add property record" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("Business module")).toHaveValue(moduleName);
    const recordTitle = "V7 create-save acceptance · " + moduleName;
    await dialog.getByLabel("Record / deal name *").fill(recordTitle);
    const steps = dialog.getByRole("navigation", { name: "Record form steps" });

    await activate(steps.getByRole("button", { name: "Step 2: People" }));
    await expect(dialog.getByTestId("property-form-step-title")).toHaveText("People & relationships");
    await expect(dialog.getByText("Follow-up contacts (multiple people)")).toBeVisible();

    await activate(steps.getByRole("button", { name: "Step 3: Property" }));
    await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Property & collateral");
    const referenceField = dialog.getByLabel("Reference / external ID");
    await expect(referenceField).toBeVisible();
    const referenceValue = "V7-REF-" + moduleName.replace(/[^a-z0-9]+/gi, "-");
    await referenceField.fill(referenceValue);

    await activate(steps.getByRole("button", { name: "Step 4: Terms" }));
    await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Valuation & module terms");
    await expect(dialog.locator(".ax-valuation-fields")).toBeVisible();
    await dialog.locator('.ax-valuation-fields input[aria-label="Amount in Indian rupees"]').first().fill("123456");
    if (moduleName === "Sharing Property") {
      await expect(dialog.getByText("Ownership & transfer")).toBeVisible();
      await expect(dialog.getByText("Mortgage & loan")).toBeVisible();
    } else {
      await expect(dialog.getByText(moduleName.toUpperCase() + " TERMS", { exact: true })).toBeVisible();
    }

    await activate(steps.getByRole("button", { name: "Step 5: Review" }));
    await expect(dialog.getByTestId("property-form-step-title")).toHaveText("Next steps & save");
    await dialog.getByLabel("Next action / person to call").fill("Verify V7 record creation and follow-up.");
    await expect(dialog.getByRole("button", { name: "Save record" })).toBeVisible();

    await activate(dialog.getByRole("button", { name: "Save record" }));
    await expect(dialog).toHaveCount(0);
    await expect.poll(async () => page.evaluate(({ title, moduleName, referenceValue }) => {
      const records = JSON.parse(localStorage.getItem("estateflow.properties") || "[]");
      const record = records.find(item => item.title === title && item.module === moduleName);
      return Boolean(record
        && record.moduleData?.__referenceId === referenceValue
        && Number(record.ratePerUnit) === 123456
        && record.nextAction === "Verify V7 record creation and follow-up.");
    }, { title: recordTitle, moduleName, referenceValue })).toBe(true);
  }
});
