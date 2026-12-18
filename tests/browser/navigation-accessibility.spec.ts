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


test("desktop: dashboard displays the full module directory and scroll-compacting top bar", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Desktop dashboard and shared-shell acceptance.");
  await openWorkspace(page, false);
  const directory = page.getByRole("region", { name: "All workspaces" });
  await expect(directory).toBeVisible();
  await expect(directory.getByTestId("dashboard-module-Property Sale")).toBeVisible();
  await expect(directory.getByTestId("dashboard-module-Compliance & KYC")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 420));
  await expect(page.locator(".topbar")).toHaveClass(/is-compact/);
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
  await expect(page.getByRole("navigation", { name: "Asset workspaces" })).toBeVisible();
  await page.getByTestId("module-directory-Property Sale").tap();
  await expect(page.getByRole("heading", { name: "Property Sale", exact: true, level: 1 })).toBeVisible();
  await expect(dock).toBeVisible();
});
