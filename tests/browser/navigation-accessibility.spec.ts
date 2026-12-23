import { test, expect } from "@playwright/test";

async function openWorkspace(page, mobile) {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Understand assets, capital and exposure/i })).toBeVisible();
  if (mobile) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Open menu" }).click();
  }
}

async function assertSidebarNavigation(page) {
  const primary = page.getByRole("navigation", { name: "Primary workspace navigation" });
  await page.locator(".ax-sidebar-modules > summary").click();
  const modules = page.getByRole("navigation", { name: "Asset workspaces" });
  await expect(primary).toBeVisible();
  await expect(modules).toBeVisible();
  await expect(primary.getByRole("button", { name: "Asset Intelligence" })).toHaveAttribute("aria-current", "page");

  const selectors = [
    ".sidebar .nav-list button:visible",
    ".sidebar .ax-sidebar-module:visible",
    ".sidebar .ax-sidebar-modules > summary:visible",
    ".sidebar .ax-sidebar-add-custom-module:visible",
    ".sidebar .sidebar-bottom > .nav-item:visible",
    ".sidebar .mobile-close:visible",
    ".menu-toggle:visible"
  ].join(", ");

  const undersized = await page.locator(selectors).evaluateAll(elements => elements.map(element => {
    const rect = element.getBoundingClientRect();
    return {
      label: element.getAttribute("aria-label") || element.textContent?.trim() || element.tagName,
      width: Math.round(rect.width * 100) / 100,
      height: Math.round(rect.height * 100) / 100
    };
  }).filter(target => target.width < 44 || target.height < 44));

  expect(undersized, "All visible primary and module navigation targets must be at least 44×44 CSS pixels").toEqual([]);
}

test("desktop: primary and module navigation expose landmarks, active route and 44px targets", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Desktop navigation acceptance.");
  await openWorkspace(page, false);
  await assertSidebarNavigation(page);
});

test("mobile: primary and module navigation expose landmarks, active route and 44px targets", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "Mobile navigation acceptance.");
  await openWorkspace(page, true);
  await assertSidebarNavigation(page);
  await expect(page.getByRole("complementary", { name: "Primary navigation" }).getByRole("button", { name: "Close menu" })).toBeVisible();
});


test("desktop: Asset Intelligence directory is compact, searchable and domain-filtered", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Desktop Asset Intelligence directory acceptance.");
  await openWorkspace(page, false);
  const directory = page.getByRole("region", { name: "Find the right workspace." });
  await expect(directory).toBeVisible();
  await expect(directory.getByTestId("dashboard-module-Property Sale")).toBeVisible();
  await expect(directory.locator(".ax-module-directory-card")).toHaveCount(6);
  await expect(directory.getByTestId("module-directory-more")).toContainText("Show 12 more");

  await directory.getByTestId("module-category-Governance").click();
  await expect(directory.locator(".ax-module-directory-card")).toHaveCount(1);
  await expect(directory.getByTestId("dashboard-module-Compliance & KYC")).toBeVisible();

  await directory.getByRole("button", { name: /^All/ }).click();
  await directory.getByRole("searchbox", { name: "Search asset workspaces" }).fill("litigation");
  await expect(directory.locator(".ax-module-directory-card")).toHaveCount(1);
  await expect(directory.getByTestId("dashboard-module-Litigation")).toBeVisible();

  await directory.getByRole("searchbox", { name: "Search asset workspaces" }).fill("");
  await directory.getByTestId("module-directory-more").click();
  await expect(directory.locator(".ax-module-directory-card")).toHaveCount(18);
  await page.evaluate(() => window.scrollTo(0, 420));
  await expect(page.locator(".topbar")).toHaveClass(/is-compact/);
});

test("mobile: Asset Intelligence shows a short card set and touch-friendly domain filters", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "Mobile Asset Intelligence directory acceptance.");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Understand assets, capital and exposure/i })).toBeVisible();
  const directory = page.getByRole("region", { name: "Find the right workspace." });
  await expect(directory.locator(".ax-module-directory-card")).toHaveCount(6);
  await expect(directory.getByTestId("module-category-Real Assets")).toBeVisible();
  await directory.getByTestId("module-category-Real Assets").tap();
  await expect(directory.locator(".ax-module-directory-card")).toHaveCount(3);
  await expect(directory.getByTestId("dashboard-module-Agricultural Land")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("desktop and mobile: each module has exact manual address plus separate optional GPS", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Understand assets, capital and exposure/i })).toBeVisible();
  await page.route("https://photon.komoot.io/reverse/**", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      features: [{
        properties: {
          name: "42 Residency Road",
          city: "Bengaluru",
          state: "Karnataka",
          country: "India"
        }
      }]
    })
  }));
  await page.context().grantPermissions(["geolocation"]);
  await page.context().setGeolocation({ latitude: 12.9716, longitude: 77.5946, accuracy: 7 });
  await page.getByRole("button", { name: "New record", exact: true }).click();
  const location = page.getByTestId("module-location-panel");
  await expect(location).toBeVisible();
  const address = location.getByRole("combobox", { name: /Exact address, landmark, village, PIN code or court/i });
  await address.fill("Plot 18, Residency Road, Bengaluru 560025");
  await expect(location).toContainText("No GPS permission is requested when you type an address.");
  await location.getByRole("button", { name: "Use current GPS" }).click();
  await expect(location.getByText(/12\.9716000, 77\.5946000/)).toBeVisible();
  await expect(address).toHaveValue("Plot 18, Residency Road, Bengaluru 560025");
  await expect(location).toContainText("42 Residency Road, Bengaluru, Karnataka, India");
  await location.getByRole("button", { name: "Use this address" }).click();
  await expect(address).toHaveValue("42 Residency Road, Bengaluru, Karnataka, India");
  await address.fill("Manually edited address, Bengaluru");
  await location.getByRole("button", { name: "Remove GPS coordinates" }).click();
  await expect(address).toHaveValue("Manually edited address, Bengaluru");
  await expect(location).toContainText("No GPS point added. This is optional.");
});

test("mobile: persistent navigation opens all module routes from the shared shell", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "Mobile persistent navigation acceptance.");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Understand assets, capital and exposure/i })).toBeVisible();
  const dock = page.getByRole("navigation", { name: "Mobile quick navigation" });
  await expect(dock).toBeVisible();
  await dock.getByRole("button", { name: "Open Work Assignment Directory" }).tap();
  await expect(page.getByRole("heading", { name: "Work Assignment Directory", exact: true, level: 1 })).toBeVisible();
  await expect(dock.getByRole("button", { name: "Open Work Assignment Directory" })).toHaveAttribute("aria-current", "page");

  // Contacts remains a full workspace in the primary drawer; only its quick-dock slot changed.
  await dock.getByRole("button", { name: "Modules" }).tap();
  const primary = page.getByRole("navigation", { name: "Primary workspace navigation" });
  await expect(primary).toBeVisible();
  await primary.getByRole("button", { name: "Contacts" }).tap();
  await expect(page.getByRole("heading", { name: "Contacts", exact: true, level: 1 })).toBeVisible();

  await dock.getByRole("button", { name: "Modules" }).tap();
  await page.locator(".ax-sidebar-modules > summary").tap();
  await expect(page.getByRole("navigation", { name: "Asset workspaces" })).toBeVisible();
  await page.getByTestId("module-directory-Property Sale").tap();
  await expect(page.getByRole("heading", { name: "Property Sale", exact: true, level: 1 })).toBeVisible();
  await expect(dock).toBeVisible();
});
