import { test, expect } from "@playwright/test";

const sampleRecord = {
  id: "ax-house-visual-record",
  title: "Bengaluru commercial asset",
  module: "Property Sale",
  location: "Bengaluru, Karnataka",
  value: "125000000",
  status: "Active",
  contact: "A. Rao",
  primaryContactId: "",
  targetDeadline: "",
  nextFollowUpDate: "2027-01-12",
  nextAction: "Confirm title review",
  notes: "Visual acceptance fixture only.",
  createdAt: "2026-12-29T08:00:00.000Z",
  surveyNumber: "BBMP-AX-014",
  ownershipDetails: "Single owner",
  areaValue: "8400",
  areaUnit: "sq ft",
  dimensions: "",
  ratePerUnit: "",
  moduleData: {}
};

test("AXIVESTRA Core: capture desktop and mobile product surfaces and verify record drawer", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile-chromium";
  test.skip(!mobile && testInfo.project.name !== "desktop-chromium", "Visual review uses desktop and mobile Chromium only.");
  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 });
  await page.addInitScript(record => {
    localStorage.setItem("estateflow.properties", JSON.stringify([record]));
  }, sampleRecord);
  await page.goto("/");
  await expect(page.locator(".app-shell.ax-modern-shell")).toBeVisible();
  const moduleGrid = page.locator(".ax-module-card-grid");
  await expect(moduleGrid).toBeVisible();
  const moduleCards = moduleGrid.locator(".ax-module-directory-card");
  expect(await moduleCards.count()).toBeGreaterThan(0);
  expect(await moduleGrid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length)).toBe(mobile ? 1 : 2);
  const firstModuleCard = moduleCards.first();
  await expect(firstModuleCard.locator(".ax-module-directory-card__icon svg")).toBeVisible();
  const cornerDecoration = await firstModuleCard.evaluate(el => {
    const style = getComputedStyle(el, "::before");
    return { borderRadius: style.borderRadius, boxShadow: style.boxShadow };
  });
  expect(cornerDecoration.borderRadius).toBe("0px");
  expect(cornerDecoration.boxShadow).toBe("none");
  if (mobile) {
    const layout = await firstModuleCard.evaluate(el => {
      const box = (selector: string) => {
        const node = el.querySelector(selector);
        if (!node) throw new Error(`Missing card child: ${selector}`);
        const r = node.getBoundingClientRect();
        return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      };
      const domain = el.querySelector(".ax-module-directory-card__domain");
      if (!domain) throw new Error("Missing card child: domain");
      return {
        icon: box(".ax-module-directory-card__icon"),
        body: box(".ax-module-directory-card__body"),
        domain: box(".ax-module-directory-card__domain"),
        domainPosition: getComputedStyle(domain).position,
        title: box(".ax-module-directory-card__title"),
        description: box(".ax-module-directory-card__description"),
        footer: box(".ax-module-directory-card__footer")
      };
    });
    expect(layout.body.x).toBeGreaterThan(layout.icon.right);
    expect(layout.domainPosition).toBe("static");
    expect(layout.domain.y).toBeGreaterThanOrEqual(layout.body.y);
    expect(layout.title.y).toBeGreaterThanOrEqual(layout.domain.bottom);
    expect(layout.description.y).toBeGreaterThanOrEqual(layout.title.bottom);
    expect(layout.footer.y).toBeGreaterThanOrEqual(layout.body.bottom);
    expect(layout.footer.width).toBeGreaterThan(layout.body.width);
  } else {
    const lineBefore=await firstModuleCard.evaluate(el=>getComputedStyle(el,"::after").transform);
    await firstModuleCard.hover();
    await expect.poll(()=>firstModuleCard.evaluate(el=>getComputedStyle(el,"::after").transform)).not.toBe(lineBefore);
  }
  if (mobile) {
    const categoryRail = page.getByRole("group", { name: "Filter workspaces by domain" });
    const railMetrics = await categoryRail.evaluate(element => ({
      overflowX: getComputedStyle(element).overflowX,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      buttonCount: element.querySelectorAll("button").length
    }));
    expect(railMetrics.overflowX).toBe("auto");
    expect(railMetrics.scrollWidth).toBeGreaterThan(railMetrics.clientWidth);
    expect(railMetrics.buttonCount).toBeGreaterThan(4);
  }
  await page.screenshot({ path: testInfo.outputPath("axivestra-house-home.png"), fullPage: true });

  if (mobile) {
    await page.getByRole("button", { name: "Open menu" }).click();
  }
  const directory = page.locator(".ax-sidebar-modules");
  if (!(await directory.evaluate(element => element.open))) {
    await directory.locator(":scope > summary").click();
  }
  await page.getByRole("navigation", { name: "Asset workspaces" }).getByRole("button", { name: "Property Sale" }).click();
  await expect(page.getByRole("heading", { name: "Property Sale", level: 1 })).toBeVisible();
  const title = page.getByRole("button", { name: "Bengaluru commercial asset", exact: true });
  await expect(title).toBeVisible();
  if (mobile) {
    const recordGeometry = await page.locator(".ax-module-record-row").first().evaluate(element => {
      const heading = element.querySelector("h3");
      const location = element.querySelector(".ax-record-location");
      const value = element.querySelector(".ax-record-value");
      if (!heading || !location || !value) throw new Error("Missing record heading, location or value");
      return {
        headingY: heading.getBoundingClientRect().y,
        locationY: location.getBoundingClientRect().y,
        valueY: value.getBoundingClientRect().y,
        valueWhiteSpace: getComputedStyle(value).whiteSpace,
        valueHeight: value.getBoundingClientRect().height
      };
    });
    expect(recordGeometry.headingY).toBeLessThan(recordGeometry.locationY);
    expect(recordGeometry.locationY).toBeLessThan(recordGeometry.valueY);
    expect(recordGeometry.valueWhiteSpace).toBe("nowrap");
    expect(recordGeometry.valueHeight).toBeLessThan(36);
  }
  if (mobile) {
    const showIntelligence = page.getByRole("button", { name: "View intelligence details" });
    await expect(showIntelligence).toBeVisible();
    await expect(page.getByPlaceholder("India / Global / Singapore")).toHaveCount(0);
    await showIntelligence.click();
    await expect(page.getByPlaceholder("India / Global / Singapore")).toBeVisible();
    await expect(page.getByRole("button", { name: "Hide intelligence details" })).toBeVisible();
    await page.getByRole("button", { name: "Hide intelligence details" }).click();
  }
  await page.screenshot({ path: testInfo.outputPath("axivestra-house-property-register.png"), fullPage: true });
  await title.click();

  const drawer = page.getByRole("dialog", { name: "Record details: Bengaluru commercial asset" });
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText("Bengaluru, Karnataka");
  for (const label of ["Value / exposure", "Next follow-up", "Next action", "Ownership / parties", "Survey / property ID", "Area", "Notes / evidence"]) {
    await expect(drawer.getByText(label, { exact: true })).toHaveCount(1);
  }
  const dialogHeader = drawer.locator(".ax-hub-record-modal__head");
  const dialogTitle = drawer.locator("#ax-module-detail-title");
  const closeButton = drawer.getByRole("button", { name: "Close record details" });
  await expect(dialogHeader).toBeInViewport();
  await expect(dialogTitle).toBeInViewport();
  await expect(closeButton).toBeInViewport();
  await expect(dialogTitle).toBeFocused();
  const bounds = await drawer.boundingBox();
  expect(bounds).not.toBeNull();
  if (bounds) {
    expect(bounds.x).toBeGreaterThanOrEqual(mobile ? 0 : 700);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.y).toBeLessThanOrEqual(1);
    expect(bounds.width).toBeGreaterThan(mobile ? 380 : 600);
    expect(bounds.height).toBeGreaterThan(mobile ? 820 : 980);
  }
  const scrollTop = await drawer.evaluate(element => element.scrollTop);
  expect(scrollTop).toBe(0);
  const editButton = drawer.getByRole("button", { name: "Edit record" });
  await editButton.scrollIntoViewIfNeeded();
  await expect(editButton).toBeInViewport();
  await drawer.evaluate(element => { element.scrollTop = 0; });
  await expect(dialogHeader).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath("axivestra-house-record-drawer.png"), fullPage: false });
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(title).toBeFocused();
});
