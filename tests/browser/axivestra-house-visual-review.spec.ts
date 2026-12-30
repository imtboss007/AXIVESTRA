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
  await page.screenshot({ path: testInfo.outputPath("axivestra-house-property-register.png"), fullPage: true });
  await title.click();

  const drawer = page.getByRole("dialog", { name: "Record details: Bengaluru commercial asset" });
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText("Bengaluru, Karnataka");
  const bounds = await drawer.boundingBox();
  expect(bounds).not.toBeNull();
  if (bounds) {
    expect(bounds.x).toBeGreaterThanOrEqual(mobile ? 0 : 700);
    expect(bounds.width).toBeGreaterThan(mobile ? 360 : 600);
  }
  await page.screenshot({ path: testInfo.outputPath("axivestra-house-record-drawer.png"), fullPage: false });
});
