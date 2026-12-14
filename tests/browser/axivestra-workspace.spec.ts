import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";


function readStoredZipEntries(filePath: string): Map<string, string> {
  const bytes = readFileSync(filePath);
  const entries = new Map<string, string>();
  let offset = 0;
  while (offset + 30 <= bytes.length && bytes.readUInt32LE(offset) === 0x04034b50) {
    const compression = bytes.readUInt16LE(offset + 8);
    if (compression !== 0) throw new Error("Unexpected compressed entry in AXIVESTRA XLSX export.");
    const size = bytes.readUInt32LE(offset + 18);
    const nameLength = bytes.readUInt16LE(offset + 26);
    const extraLength = bytes.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLength + extraLength;
    const name = bytes.toString("utf8", nameStart, nameStart + nameLength);
    entries.set(name, bytes.subarray(dataStart, dataStart + size).toString("utf8"));
    offset = dataStart + size;
  }
  if (!entries.size) throw new Error("The downloaded XLSX did not contain readable ZIP entries.");
  return entries;
}

const expectedModules = [
  "Property Sale",
  "Property Loans",
  "JV / JDA / JD",
  "SR Rate Settlement",
  "Agricultural Land",
  "Commercial Land",
  "Sharing Property",
  "Startup",
  "Equity",
  "Unsecured Company Loan",
  "Personal Loan",
  "Housing Loan",
  "House Purchase",
  "Litigation",
  "Fund & Portfolio Management",
  "Investor Relations",
  "Compliance & KYC"
];

async function openExplorer(page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Understand assets, capital and exposure/i })).toBeVisible();
  if ((page.viewportSize()?.width || 1440) <= 720) await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByText("Workspace Explorer", { exact: true }).first().click();
  await expect(page.getByRole("region", { name: "AXIVESTRA orbital workspace navigation" })).toBeVisible();
}

test("desktop: all 17 workspaces, detail panels, view controls, filters and orbital motion", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Desktop-only orbital interaction checks.");
  await openExplorer(page);
  const hub = page.getByRole("region", { name: "AXIVESTRA orbital workspace navigation" });
  await hub.getByRole("button", { name: "Pause rotation" }).click();
  const nodes = hub.locator("button.ax-orbit-node");
  await expect(nodes).toHaveCount(17);
  await expect(hub.locator(".ax-orbit-telemetry")).toBeVisible();
  await expect(hub.locator(".ax-orbit-telemetry__metric").first()).toContainText("17");
  await expect(hub.locator(".ax-orbit-constellation")).toBeVisible();
  await expect(hub.locator(".ax-orbit-atmosphere .ax-orbit-beacon")).toHaveCount(4);
  await expect(hub.locator(".ax-orbit-ring")).toHaveCount(1);
  await expect(hub.locator('.ax-orbit-node-slot[data-module-shell="outer"]')).toHaveCount(9);
  await expect(hub.locator('.ax-orbit-node-slot[data-module-shell="inner"]')).toHaveCount(8);
  const stage = hub.locator(".ax-orbit-stage");
  await expect(stage).toHaveAttribute("data-orbit-dimensionality", "3d");
  await expect(stage).toHaveCSS("perspective", "1250px");
  await expect(hub.locator(".ax-orbit-core__sphere")).toHaveCSS("animation-name", "none");
  await expect(hub.locator(".ax-orbit-ring--outer")).toHaveCSS("transform-style", "preserve-3d");
  await expect(hub.locator(".ax-orbit-node-slot").nth(2)).toHaveCSS("transform", /matrix3d/);
  const stageBox = await stage.boundingBox();
  const nodeBoxes = await nodes.evaluateAll(elements => elements.map(element => {
    const rect = element.getBoundingClientRect();
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
  }));
  expect(stageBox).not.toBeNull();
  for (const rect of nodeBoxes) {
    expect(rect.left).toBeGreaterThanOrEqual(stageBox!.x - 1);
    expect(rect.right).toBeLessThanOrEqual(stageBox!.x + stageBox!.width + 1);
    expect(rect.top).toBeGreaterThanOrEqual(stageBox!.y - 1);
    expect(rect.bottom).toBeLessThanOrEqual(stageBox!.y + stageBox!.height + 1);
  }
  await expect(hub.locator(".ax-orbit-core__sphere")).toHaveCSS("animation-name", "none");
  await expect(hub.locator(".ax-orbit-core__surface")).toHaveCSS("animation-name", "ax-orbit-core-surface-spin");
  await stage.evaluate(element => element.scrollIntoView({ block: "center", inline: "center" }));
  const desktopTarget = await nodes.evaluateAll(elements => {
    for (const element of elements) {
      const rect = element.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      if (hit === element || element.contains(hit)) {
        return { label: element.getAttribute("aria-label"), name: element.querySelector("strong")?.textContent?.trim() };
      }
    }
    return null;
  });
  expect(desktopTarget).not.toBeNull();
  await hub.getByRole("button", { name: desktopTarget!.label! }).click({ force: true });
  await expect(page.getByRole("heading", { name: desktopTarget!.name!, level: 1 })).toBeVisible();
  await page.locator(".nav-list").getByRole("button", { name: "Workspace Explorer" }).click();
  await expect(hub).toBeVisible();

  await hub.getByRole("button", { name: "Grid", exact: true }).click();
  await expect(hub).toHaveClass(/is-grid-view/);
  for (const name of expectedModules) {
    const node = hub.getByRole("button", { name: "Inspect " + name + " details" });
    await expect(node).toBeVisible();
    await node.click({ force: true });
    await expect(node).toHaveAttribute("aria-pressed", "true");
    await expect(hub.getByRole("region", { name: name + " module details" })).toBeVisible();
    await hub.getByRole("button", { name: "Close module details" }).click();
  }

  await hub.getByRole("button", { name: "Orbit", exact: true }).click();
  await expect(hub).toHaveClass(/is-orbit-view/);

  await hub.getByRole("button", { name: "Resume rotation" }).click();
  const outerRing = hub.locator(".ax-orbit-ring--outer");
  await expect(outerRing).toHaveCSS("animation-name", "ax-orbit-node-orbit");
  await hub.getByRole("button", { name: "Pause rotation" }).click();
  await expect(hub).toHaveClass(/is-rotation-paused/);
  await expect(outerRing).toHaveCSS("animation-play-state", "paused");
  await hub.getByRole("button", { name: "Resume rotation" }).click();
  await expect(outerRing).toHaveCSS("animation-play-state", "running");

  await expect(hub.locator("svg.ax-orbit-routes path.ax-orbit-spoke").first()).toBeVisible();
  await expect(hub.locator("svg.ax-orbit-routes path.ax-orbit-route-path").first()).toHaveAttribute("d", /M/);

  const search = hub.getByRole("searchbox", { name: "Search workspaces or groups" });
  await search.fill("Litigation");
  await expect(nodes).toHaveCount(1);
  await expect(hub.getByRole("button", { name: /Open Litigation,/ })).toBeVisible();
  await search.fill("");
  await hub.getByRole("button", { name: /Credit\s*&\s*Lending/ }).click();
  await expect(nodes).toHaveCount(3);
  await hub.getByRole("button", { name: "All groups" }).click();
  await expect(nodes).toHaveCount(17);

  await page.getByText("Intelligence Hub", { exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "Intelligence Hub" })).toBeVisible();
});

test("mobile: explorer and all workspaces remain usable in responsive layout", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  test.skip(testInfo.project.name !== "mobile-chromium", "Mobile-only responsive checks.");
  await page.setViewportSize({ width: 390, height: 844 });
  const centerForMobileInteraction = async (locator) => locator.evaluate(element => {
    const header = document.querySelector(".topbar");
    const dock = document.querySelector(".ax-mobile-dock");
    const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
    const dockTop = dock && getComputedStyle(dock).display !== "none"
      ? dock.getBoundingClientRect().top
      : window.innerHeight;
    const safeCenter = (Math.max(12, headerBottom + 14) + Math.min(window.innerHeight - 12, dockTop - 14)) / 2;
    const rect = element.getBoundingClientRect();
    const delta = rect.top + rect.height / 2 - safeCenter;
    // AXIVESTRA intentionally uses smooth document scrolling. Browser acceptance
    // must position touch targets instantly so the fixed header/dock cannot cover
    // them while Playwright waits for stability.
    if (Math.abs(delta) > 1) {
      window.scrollTo({ top: window.scrollY + delta, behavior: "instant" });
    }
  });
  await openExplorer(page);
  const hub = page.getByRole("region", { name: "AXIVESTRA orbital workspace navigation" });
  await expect(hub.locator("button.ax-orbit-node")).toHaveCount(17);
  await expect(hub.locator(".ax-orbit-telemetry")).toBeVisible();
  await expect(hub.locator(".ax-orbit-telemetry__metric").first()).toContainText("17");
  await expect(hub.locator(".ax-orbit-constellation")).toBeVisible();
  await expect(hub.locator(".ax-orbit-atmosphere .ax-orbit-beacon")).toHaveCount(4);
  await expect(hub.locator(".ax-orbit-ring")).toHaveCount(1);
  await expect(hub.locator('.ax-orbit-node-slot[data-module-shell="outer"]')).toHaveCount(9);
  await expect(hub.locator('.ax-orbit-node-slot[data-module-shell="inner"]')).toHaveCount(8);
  const mobileStage = hub.locator(".ax-orbit-stage");
  await expect(mobileStage).toHaveAttribute("data-orbit-dimensionality", "3d");
  await expect(mobileStage).toHaveAttribute("data-mobile-orbit-layout", "staggered-ellipse");
  await expect(hub.locator(".ax-orbit-core__sphere")).toHaveCSS("animation-name", "none");
  const mobileOuterRing = hub.locator(".ax-orbit-ring--outer");
  await expect(hub.locator("button.ax-orbit-node").first()).toHaveCSS("width", "62px");
  await expect(mobileOuterRing).toHaveCSS("animation-name", "ax-orbit-node-orbit");
  await expect(mobileOuterRing).toHaveCSS("transform-style", "preserve-3d");
  await expect(hub.getByRole("button", { name: "Pause rotation" })).toBeVisible();
  await hub.getByRole("button", { name: "Pause rotation" }).click();
  await expect(mobileOuterRing).toHaveCSS("animation-play-state", "paused");
  await hub.getByRole("button", { name: "Resume rotation" }).click();
  await expect(mobileOuterRing).toHaveCSS("animation-play-state", "running");
  await expect(hub.locator(".ax-orbit-node-slot").nth(2)).toHaveCSS("transform", /matrix3d/);
  const mobileStageBox = await mobileStage.boundingBox();
  const mobileNodeBoxes = await hub.locator("button.ax-orbit-node").evaluateAll(elements => elements.map(element => {
    const rect = element.getBoundingClientRect();
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
  }));
  expect(mobileStageBox).not.toBeNull();
  for (const rect of mobileNodeBoxes) {
    expect(rect.left).toBeGreaterThanOrEqual(mobileStageBox!.x - 1);
    expect(rect.right).toBeLessThanOrEqual(mobileStageBox!.x + mobileStageBox!.width + 1);
    expect(rect.top).toBeGreaterThanOrEqual(mobileStageBox!.y - 1);
    expect(rect.bottom).toBeLessThanOrEqual(mobileStageBox!.y + mobileStageBox!.height + 1);
  }
  await expect(hub.locator(".ax-orbit-core__sphere")).toHaveCSS("animation-name", "none");
  await expect(hub.locator(".ax-orbit-core__surface")).toHaveCSS("animation-name", "ax-orbit-core-surface-spin");
  await mobileStage.scrollIntoViewIfNeeded();
  await expect(mobileStage).toBeInViewport();
  const mobileTarget = await hub.locator("button.ax-orbit-node").evaluateAll(elements => {
    for (const element of elements) {
      const rect = element.getBoundingClientRect();
      const samples = [
        [rect.left + rect.width / 2, rect.top + rect.height / 2],
        [rect.left + 6, rect.top + rect.height / 2],
        [rect.right - 6, rect.top + rect.height / 2],
        [rect.left + rect.width / 2, rect.top + 6],
        [rect.left + rect.width / 2, rect.bottom - 6],
      ];
      for (const [x, y] of samples) {
        const hit = document.elementFromPoint(x, y);
        const actualCard = hit instanceof Element ? hit.closest("button.ax-orbit-node") : null;
        if (actualCard) {
          return { label: actualCard.getAttribute("aria-label"), name: actualCard.querySelector("strong")?.textContent?.trim() };
        }
      }
    }
    return null;
  });
  if (!mobileTarget) {
    const diagnostics = await hub.locator("button.ax-orbit-node").evaluateAll(elements => elements.slice(0, 8).map(element => {
      const rect = element.getBoundingClientRect();
      const samples = [
        [rect.left + rect.width / 2, rect.top + rect.height / 2],
        [rect.left + 6, rect.top + rect.height / 2],
        [rect.right - 6, rect.top + rect.height / 2],
        [rect.left + rect.width / 2, rect.top + 6],
        [rect.left + rect.width / 2, rect.bottom - 6],
      ];
      return {
        label: element.getAttribute("aria-label"),
        rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
        pointerEvents: getComputedStyle(element).pointerEvents,
        zIndex: getComputedStyle(element).zIndex,
        hits: samples.map(([x, y]) => {
          const hit = document.elementFromPoint(x, y);
          return {
            x, y,
            tag: hit?.tagName || null,
            className: typeof hit?.className === "string" ? hit.className : "",
            label: hit?.getAttribute?.("aria-label") || null,
          };
        }),
      };
    }));
    console.log("[AXIVESTRA MOBILE ORBIT HIT TEST]", JSON.stringify(diagnostics));
  }
  expect(mobileTarget).not.toBeNull();
  await hub.getByRole("button", { name: mobileTarget!.label! }).click({ force: true });
  await expect(page.getByRole("heading", { name: mobileTarget!.name!, level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByText("Workspace Explorer", { exact: true }).first().click();
  await expect(hub).toBeVisible();
  await hub.getByRole("button", { name: "Grid", exact: true }).click();
  await expect(hub).toHaveClass(/is-grid-view/);
  for (const name of expectedModules) {
    const node = hub.getByRole("button", { name: "Inspect " + name + " details" });
    await expect(node).toBeVisible();
    await centerForMobileInteraction(node);
    await node.tap();
    await expect(node).toHaveAttribute("aria-pressed", "true");
    await expect(hub.getByRole("region", { name: name + " module details" })).toBeVisible();
    await hub.getByRole("button", { name: "Close module details" }).click();
  }
  const search = hub.getByRole("searchbox", { name: "Search workspaces or groups" });
  await search.fill("Litigation");
  await expect(hub.locator("button.ax-orbit-node")).toHaveCount(1);
  await search.fill("");
  await hub.getByRole("button", { name: "Credit & Lending", exact: false }).click();
  await expect(hub.locator("button.ax-orbit-node")).toHaveCount(3);
  await hub.getByRole("button", { name: "All groups" }).click();
  await expect(hub.locator("button.ax-orbit-node")).toHaveCount(17);
  const horizontalOverflow = await page.evaluate(() =>
    Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth
  );
  expect(horizontalOverflow).toBeLessThanOrEqual(1);
});

test("desktop: all primary workspaces are reachable from navigation", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Primary route sweep runs on desktop only.");
  await page.goto("/");
  const nav = page.locator(".nav-list");
  const routes = [
    "Asset Intelligence", "Workspace Explorer", "Intelligence Hub", "AXIVESTRA Shift",
    "All Properties", "Contacts", "Follow-up Registry", "Client & Deal Hub",
    "Financials", "Documents", "Schedule & Tasks", "Risk & Compliance",
    "Approvals", "WhatsApp Automation"
  ];
  await expect(nav.getByRole("button",{name:"Property Sharing",exact:true})).toHaveCount(0);
  await expect(page.getByTestId("module-directory-Sharing Property")).toBeVisible();
  for (const route of routes) {
    await nav.getByRole("button", { name: new RegExp("^" + route) }).click();
    const expectedHeading = route === "Asset Intelligence" ? /Understand assets, capital and exposure/i : new RegExp("^" + route + "$");
    await expect(page.getByRole("heading", { name: expectedHeading }).first()).toBeVisible();
    await expect(nav.getByRole("button", { name: new RegExp("^" + route) })).toHaveClass(/active/);
  }
});



test("mobile navigation exposes drawer state and restores focus on close",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="mobile-chromium","Mobile drawer accessibility checks.");
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  const toggle=page.getByRole("button",{name:"Open menu"});
  await expect(toggle).toHaveAttribute("aria-expanded","false");
  await expect(toggle).toHaveAttribute("aria-controls","axivestra-primary-sidebar");
  await toggle.click();
  const sidebar=page.locator("#axivestra-primary-sidebar");
  await expect(sidebar).toHaveAttribute("role","complementary");
  await expect(sidebar).toHaveAttribute("aria-label","Primary navigation");
  await expect(sidebar).toHaveClass(/sidebar-open/);
  await expect(page.getByRole("complementary",{name:"Primary navigation"})).toHaveCount(1);
  await expect(toggle).toHaveAttribute("aria-expanded","true");
  await page.keyboard.press("Escape");
  await expect(sidebar).not.toHaveClass(/sidebar-open/);
  await expect(sidebar).toHaveAttribute("aria-hidden","true");
  await expect(toggle).toHaveAttribute("aria-expanded","false");
  await expect(toggle).toBeFocused();

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded","true");
  await page.keyboard.press("Escape");
  await expect(sidebar).not.toHaveClass(/sidebar-open/);
  await expect(sidebar).toHaveAttribute("aria-hidden","true");
  await expect(toggle).toHaveAttribute("aria-expanded","false");
  await expect(toggle).toBeFocused();
});

test("mobile: all 17 domain workspaces remain reachable, overflow-free and touch-sized",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="mobile-chromium","Mobile domain-route acceptance.");
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:/Understand assets, capital and exposure/i})).toBeVisible();

  const routes=[
    {name:"Property Sale",directory:true},
    {name:"Property Loans",directory:true},
    {name:"JV / JDA / JD",directory:true},
    {name:"SR Rate Settlement",directory:true},
    {name:"Agricultural Land",directory:true},
    {name:"Commercial Land",directory:true},
    {name:"Property Sharing",directory:true},
    {name:"Startup",directory:true},
    {name:"Equity",directory:true},
    {name:"Unsecured Company Loan",directory:true},
    {name:"Personal Loan",directory:true},
    {name:"Housing Loan",directory:true},
    {name:"House Purchase",directory:true},
    {name:"Litigation",directory:true},
    {name:"Fund & Portfolio Management",directory:true},
    {name:"Investor Relations",directory:true},
    {name:"Compliance & KYC",directory:true}
  ];
  const sidebar=page.locator(".sidebar");
  const overflow=async()=>page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth);
  const openMenu=async()=>{
    if(!(await sidebar.evaluate(el=>el.classList.contains("sidebar-open")))){
      await page.getByRole("button",{name:"Open menu"}).click();
      await expect(sidebar).toHaveClass(/sidebar-open/);
    }
  };

  await openMenu();
  const menuButton=page.getByRole("button",{name:"Open menu"});
  const menuHeight=await menuButton.evaluate(el=>el.getBoundingClientRect().height);
  expect(menuHeight).toBeGreaterThanOrEqual(44);
  const primaryTargets=await page.locator(".nav-list .nav-item").evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().height));
  expect(primaryTargets.length).toBeGreaterThan(0);
  expect(primaryTargets.every(height=>height>=44)).toBeTruthy();
  const directoryTargets=await page.locator(".ax-sidebar-module-list .ax-sidebar-module").evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().height));
  expect(directoryTargets.length).toBeGreaterThan(0);
  expect(directoryTargets.every(height=>height>=44)).toBeTruthy();
  await page.keyboard.press("Escape");
  await expect(sidebar).not.toHaveClass(/sidebar-open/);

  for(const route of routes){
    await openMenu();
    const moduleId=route.name==="Property Sharing"?"Sharing Property":route.name;
    const target=page.getByTestId("module-directory-"+moduleId);
    await expect(target).toBeVisible();
    await target.click();
    const expected=route.name==="Property Sharing"?"Property Sharing":route.name;
    await expect(page.getByRole("heading",{name:expected,exact:true,level:1})).toBeVisible();
    await expect(sidebar).not.toHaveClass(/sidebar-open/);
    expect(await overflow()).toBeLessThanOrEqual(1);
  }

  await page.setViewportSize({width:360,height:800});
  for(const name of ["Property Sale","Financials","Documents","Risk & Compliance","Property Sharing"]){
    await openMenu();
    const target=["Financials","Documents","Risk & Compliance"].includes(name)
      ? page.locator(".nav-list").getByRole("button",{name,exact:true})
      : page.getByTestId("module-directory-"+(name==="Property Sharing"?"Sharing Property":name));
    await target.click();
    const expected=name==="Property Sharing"?"Property Sharing":name;
    await expect(page.getByRole("heading",{name:new RegExp("^"+expected+"$"),level:1})).toBeVisible();
    expect(await overflow()).toBeLessThanOrEqual(1);
  }
});

test("desktop: Explorer quick links open the linked operational views", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Explorer shortcut checks run on desktop only.");
  await openExplorer(page);
  let hub = page.getByRole("region", { name: "AXIVESTRA orbital workspace navigation" });
  await hub.getByRole("button", { name: "AXIVESTRA Shift", exact: true }).click();
  await expect(page.getByRole("heading", { name: "AXIVESTRA Shift" })).toBeVisible();
  await page.locator(".nav-list").getByRole("button", { name: "Workspace Explorer" }).click();
  hub = page.getByRole("region", { name: "AXIVESTRA orbital workspace navigation" });
  await hub.getByRole("button", { name: "Open all records" }).click();
  await expect(page.getByRole("heading", { name: "All Properties", level: 1 })).toBeVisible();
});




test("desktop and mobile: all report views independently include or omit contact and group data", async ({ page }, testInfo) => {
  const sample = {
    properties: [{
      id: "qa-sr-settlement-001",
      title: "QA Bengaluru settlement record",
      module: "SR Rate Settlement",
      location: "Bengaluru",
      value: "350000000",
      status: "Active",
      contact: "Primary QA Contact",
      primaryContactId: "qa-primary-contact",
      createdAt: "2026-11-13T09:00:00.000Z",
      nextFollowUpDate: "2026-11-14",
      nextAction: "Confirm settlement terms",
      notes: "Browser-only seeded record; no live data is changed.",
      surveyNumber: "",
      ownershipDetails: "",
      areaValue: "86500",
      areaUnit: "sq ft",
      dimensions: "",
      ratePerUnit: "400000000",
      moduleData: {
        srRate: "400000000",
        marketRatePerUnit: "800000000",
        settlementAmount: "350000000",
        __followUpContactIds: "qa-follow-contact",
        __primaryGroupIds: "qa-primary-group",
        __followUpGroupIds: "qa-follow-group",
        __followUps: JSON.stringify([{
          id: "qa-follow-entry",
          contactIds: ["qa-follow-contact"],
          description: "QA follow-up for Bengaluru settlement",
          amount: "350000000",
          date: "2026-11-14",
          time: "10:30",
          priority: "High",
          status: "Open",
          notes: "Seeded for browser export verification",
          nextAction: "Call contact",
          assignedAt: "2026-11-13T09:00:00.000Z"
        }])
      }
    }],
    contacts: [
      { id: "qa-primary-contact", name: "Primary QA Contact", phone: "9000000001", role: "Owner", notes: "" },
      { id: "qa-follow-contact", name: "Follow-up QA Contact", phone: "9000000002", role: "Broker", notes: "" }
    ],
    groups: [
      { id: "qa-primary-group", jid: "qa-primary-group@g.us", name: "Primary QA Group" },
      { id: "qa-follow-group", jid: "qa-follow-group@g.us", name: "Follow-up QA Group" }
    ]
  };
  await page.addInitScript((seed) => {
    localStorage.setItem("estateflow.properties", JSON.stringify(seed.properties));
    localStorage.setItem("estateflow.contacts", JSON.stringify(seed.contacts));
    localStorage.setItem("estateflow.whatsappGroups", JSON.stringify(seed.groups));
    localStorage.setItem("estateflow.tasks", JSON.stringify([]));
  }, sample);
  await page.goto("/");
  const mobile = (page.viewportSize()?.width || 1440) <= 720;
  const openSection = async (name: string) => {
    if (mobile) await page.getByRole("button", { name: "Open menu" }).click();
    await page.locator(".nav-list").getByRole("button", { name: new RegExp("^" + name) }).click();
  };
  const assertFourOptions = async (labels: string[]) => {
    for (const label of labels) {
      const box = page.getByRole("checkbox", { name: label, exact: true });
      await expect(box).toBeVisible();
      await expect(box).toBeChecked();
    }
  };
  const centerForMobileInteraction = async (locator) => locator.evaluate(element => {
    const header = document.querySelector(".topbar");
    const dock = document.querySelector(".ax-mobile-dock");
    const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
    const dockTop = dock && getComputedStyle(dock).display !== "none"
      ? dock.getBoundingClientRect().top
      : window.innerHeight;
    const safeCenter = (Math.max(12, headerBottom + 14) + Math.min(window.innerHeight - 12, dockTop - 14)) / 2;
    const rect = element.getBoundingClientRect();
    const delta = rect.top + rect.height / 2 - safeCenter;
    // AXIVESTRA intentionally uses smooth document scrolling. Browser acceptance
    // must position touch targets instantly so the fixed header/dock cannot cover
    // them while Playwright waits for stability.
    if (Math.abs(delta) > 1) {
      window.scrollTo({ top: window.scrollY + delta, behavior: "instant" });
    }
  });
  const setFourOptions = async (labels: string[], checked: boolean) => {
    for (const label of labels) {
      const box = page.getByRole("checkbox", { name: label, exact: true });
      if ((page.viewportSize()?.width || 1440) <= 720) {
        await centerForMobileInteraction(box.locator("xpath=.."));
      }
      if (checked) await box.check(); else await box.uncheck();
      await expect(box).toHaveJSProperty("checked", checked);
    }
  };
  const pdfText = async (label: string) => {
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name: label, exact: true }).click();
    const download = await pending;
    expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
    const file = await download.path();
    if (!file) throw new Error("The browser did not provide the generated PDF file.");
    return readFileSync(file).toString("latin1");
  };
  const expectIncluded = (content: string) => {
    for (const value of ["Primary QA Contact", "Follow-up QA Contact", "Primary QA Group", "Follow-up QA Group"]) {
      expect(content).toContain(value);
    }
  };
  const pptxText = async (label: string) => {
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name: label, exact: true }).click();
    const download = await pending;
    expect(download.suggestedFilename()).toMatch(/\.pptx$/i);
    const file = await download.path();
    if (!file) throw new Error("The browser did not provide the generated PowerPoint file.");
    return readFileSync(file).toString("utf8");
  };
  const expectExcluded = (content: string) => {
    for (const value of ["Primary QA Contact", "Follow-up QA Contact", "Primary QA Group", "Follow-up QA Group"]) {
      expect(content).not.toContain(value);
    }
  };

  const hubOptions = ["Include primary names", "Include follow-up names", "Include primary groups", "Include follow-up groups"];
  await openSection("Intelligence Hub");
  await expect(page.getByRole("heading", { name: "Intelligence Hub" })).toBeVisible();
  await expect(page.locator(".ax-hub-export-summary strong")).toContainText("1 matching records");
  await assertFourOptions(hubOptions);
  expectIncluded(await pdfText("Download PDF"));
  await setFourOptions(hubOptions, false);
  expectExcluded(await pdfText("Download PDF"));
  expectExcluded(await pptxText("Download PPT"));

  const registryOptions = ["Primary names", "Follow-up names", "Primary groups", "Follow-up groups"];
  await openSection("Follow-up Registry");
  await expect(page.getByRole("heading", { name: "Follow-up Registry" })).toBeVisible();
  await assertFourOptions(registryOptions);
  expectIncluded(await pdfText("Download PDF"));
  await setFourOptions(registryOptions, false);
  expectExcluded(await pdfText("Download PDF"));
  expectExcluded(await pptxText("Download PPT"));

  const moduleOptions = ["Primary names", "Follow-up names", "Primary groups", "Follow-up groups"];
  await openSection("All Properties");
  await expect(page.getByRole("heading", { name: "All Properties", level: 2 })).toBeVisible();
  await assertFourOptions(moduleOptions);
  expectIncluded(await pdfText("PDF"));
  await setFourOptions(moduleOptions, false);
  expectExcluded(await pdfText("PDF"));
  expectExcluded(await pptxText("PPT"));
});


test("desktop and mobile: every module formats crores and opens table details, hub dates and linked follow-ups", async ({ page }) => {
  const legacyModuleLabels: Record<string,string> = {
    "Property Sale":"Property Sales",
    "Property Loans":"Loan Against Property",
    "JV / JDA / JD":"Joint Development Agreement",
    "SR Rate Settlement":"SR Rate",
    "Agricultural Land":"Agri Land",
    "Commercial Land":"Commercial Property",
    "Sharing Property":"Co-owned Property",
    "Startup":"Startup Funding",
    "Equity":"Equity Investment",
    "Unsecured Company Loan":"Company Loan",
    "Personal Loan":"Personal Loans",
    "Housing Loan":"Home Loan",
    "House Purchase":"Home Purchase",
    "Litigation":"Court Case",
    "Fund & Portfolio Management":"Portfolio Management",
    "Investor Relations":"Investor Services",
    "Compliance & KYC":"KYC"
  };
  const seededProperties = expectedModules.map((module,index)=>({
    id:"qa-module-"+(index+1),title:"QA "+module+" record",module:legacyModuleLabels[module],location:"Bengaluru",
    value:"40000000",status:"Active",contact:"QA Primary Contact",primaryContactId:"qa-primary",
    createdAt:"2026-11-13T09:00:00.000Z",targetDeadline:"2026-12-01",nextFollowUpDate:"2026-11-14",
    nextAction:"Confirm next step for "+module,notes:"QA-only record for automated browser coverage.",
    surveyNumber:"QA-"+(index+1),ownershipDetails:"QA owner",areaValue:"1200",areaUnit:"sq ft",dimensions:"",
    ratePerUnit:"25000000",
    moduleData:{srRate:"25000000",marketRatePerUnit:"50000000",settlementAmount:"30000000",
      __followUpContactIds:"qa-follow",__primaryGroupIds:"qa-primary-group",__followUpGroupIds:"qa-follow-group",
      __followUps:JSON.stringify([{id:"qa-follow-"+index,contactIds:["qa-follow"],description:"QA appointment · "+module,
        amount:"40000000",date:"2026-11-14",time:"10:30",priority:"High",status:"Open",
        notes:"Automated follow-up note",nextAction:"Call QA contact",assignedAt:"2026-11-13T09:00:00.000Z"}])}
  }));
  const seed={properties:seededProperties,contacts:[
    {id:"qa-primary",name:"QA Primary Contact",phone:"9000000001",role:"Owner",notes:""},
    {id:"qa-follow",name:"QA Follow-up Contact",phone:"9000000002",role:"Broker",notes:""}
  ],groups:[
    {id:"qa-primary-group",jid:"qa-primary-group@g.us",name:"QA Primary Group"},
    {id:"qa-follow-group",jid:"qa-follow-group@g.us",name:"QA Follow-up Group"}
  ]};
  await page.addInitScript((data)=>{
    localStorage.setItem("axivestra.workspaceMode","local");
    localStorage.setItem("estateflow.properties",JSON.stringify(data.properties));
    localStorage.setItem("estateflow.contacts",JSON.stringify(data.contacts));
    localStorage.setItem("estateflow.whatsappGroups",JSON.stringify(data.groups));
    localStorage.setItem("estateflow.tasks",JSON.stringify([]));
  },seed);
  await page.goto("/");
  const mobile=(page.viewportSize()?.width||1440)<=720;
  test.setTimeout(240_000);
  const openSection=async(name:string)=>{
    if(mobile)await page.getByRole("button",{name:"Open menu"}).click();
    if(expectedModules.includes(name)) await page.getByTestId("module-directory-"+name).click();
    else await page.locator(".nav-list").getByRole("button",{name:new RegExp("^"+name)}).click();
  };
  for(const module of expectedModules){
    await openSection(module);
    if(module==="Sharing Property"){
      const sharing=page.locator(".ax-sharing-workspace");
      await expect(sharing).toBeVisible();
      await expect(sharing.getByRole("heading",{name:"Shared assets and owner positions"})).toBeVisible();
      await expect(sharing.locator(".ax-sharing-property-card")).toHaveCount(1);
      await expect(sharing.locator(".ax-sharing-property-card")).toContainText("QA Sharing Property record");
      continue;
    }
    const workbench=page.locator(".ax-module-workbench");
    await expect(workbench).toBeVisible();
    await workbench.getByRole("tab",{name:/Table/}).click();
    const row=workbench.getByRole("row",{name:new RegExp("QA "+module+" record")});
    await expect(row).toBeVisible();
    await expect(row.getByRole("cell").nth(3)).toContainText("₹4 Cr");
    await expect(row.getByRole("cell").nth(4)).toContainText("₹2.5 Cr");
    await expect(row.getByRole("cell").nth(5)).toContainText("₹5 Cr");
    await expect(row.getByRole("cell").nth(6)).toContainText("₹3 Cr");
    await row.getByRole("button",{name:"View details for QA "+module+" record"}).click();
    const dialog=page.getByRole("dialog",{name:"Record details: QA "+module+" record"});
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("₹4 Cr");
    await expect(dialog).toContainText("Settlement value");
    await expect(dialog).toContainText("QA Primary Group");
    await expect(dialog).toContainText("QA Follow-up Group");
    await expect(dialog).toContainText("QA Follow-up Contact");
    await dialog.getByRole("button",{name:"Close record details"}).click();
    if(module===expectedModules[0] || module===expectedModules[expectedModules.length-1]){
      await row.getByRole("button",{name:"Edit record"}).click();
      const editor=page.getByRole("dialog",{name:/Edit property record|Edit record|Add property record/i});
      await editor.getByRole("navigation",{name:"Record form steps"}).getByRole("button",{name:"Step 4: Terms"}).click();
      const valuationInputs=editor.locator(".ax-valuation-fields").getByLabel("Amount in Indian rupees");
      await expect(valuationInputs).toHaveCount(3);
      if(module===expectedModules[0]){
        await editor.getByRole("navigation",{name:"Record form steps"}).getByRole("button",{name:"Step 1: Overview"}).click();
        const headlineInputs=editor.locator('[data-wizard-step="overview"]').getByLabel("Amount in Indian rupees");
        await expect(headlineInputs.first()).toHaveValue("4");
        await editor.getByRole("navigation",{name:"Record form steps"}).getByRole("button",{name:"Step 4: Terms"}).click();
        await expect(valuationInputs.nth(0)).toHaveValue("2.5");
        await expect(valuationInputs.nth(1)).toHaveValue("5");
        await expect(valuationInputs.nth(2)).toHaveValue("3");
        await expect(page.locator(".ax-valuation-fields").getByLabel("Amount unit").first()).toHaveValue("crore");
      } else {
        await expect(page.locator(".ax-valuation-fields")).toContainText("SR / guidance rate per unit");
        await expect(page.locator(".ax-valuation-fields")).toContainText("Market rate per unit");
        await expect(page.locator(".ax-valuation-fields")).toContainText("Settlement value");
      }
      await page.getByRole("button",{name:"Cancel",exact:true}).click();
    }
  }
  // Export the complete register and verify every one of the 17 module worksheets contains its source record.
  if(mobile) await page.getByRole("button",{name:"Open menu"}).click();
  await page.locator(".sidebar-bottom").getByRole("button",{name:"Settings"}).click();
  const excelDownloadPromise=page.waitForEvent("download");
  await page.getByRole("button",{name:"Export all modules to Excel"}).click();
  const excelDownload=await excelDownloadPromise;
  expect(excelDownload.suggestedFilename()).toMatch(/\.xlsx$/i);
  const excelPath=await excelDownload.path();
  if(!excelPath) throw new Error("The browser did not provide the generated Excel workbook.");
  const workbookEntries=readStoredZipEntries(excelPath);
  const workbookXml=workbookEntries.get("xl/workbook.xml")||"";
  for(let index=0;index<expectedModules.length;index++){
    const module=expectedModules[index];
    const excelSafeSheetName=module.split("").map(character=>"\\/?*[]:".includes(character)?" ":character).join("").trim().slice(0,31);
    expect(workbookXml).toContain('name="'+excelSafeSheetName.replaceAll("&","&amp;")+'"');
    const worksheet=workbookEntries.get("xl/worksheets/sheet"+(index+1)+".xml")||"";
    expect(worksheet).toContain(("QA "+module+" record").replaceAll("&","&amp;"));
  }
  await expect(page.getByRole("status")).toContainText("Excel workbook export started");

  await openSection("Intelligence Hub");
  const dateButton=page.getByTestId("hub-date-open-qa-module-1");
  await expect(dateButton).toBeVisible();
  await dateButton.click();
  const hubDialog=page.getByRole("dialog",{name:"Record details: QA Property Sale record"});
  await expect(hubDialog).toBeVisible();
  await expect(hubDialog).toContainText("QA Primary Contact");
  await expect(hubDialog).toContainText("QA Follow-up Group");
  await expect(hubDialog).toContainText("₹4 Cr");
  await expect(hubDialog).toContainText("QA Follow-up Contact");
  await expect(hubDialog).toContainText("QA appointment · Property Sale");
  await expect(hubDialog).toContainText("10:30");
  await hubDialog.getByRole("button",{name:"Edit date / time and follow-up"}).click();
  await expect(page.getByLabel("Follow-up date *")).toHaveValue("2026-11-14");
  await expect(page.getByLabel("Follow-up time")).toHaveValue("10:30");
  await page.getByLabel("Follow-up date *").fill("2026-11-15");
  await page.getByLabel("Follow-up time").fill("11:15");
  // Saving from the Hub must refresh the same linked follow-up shown in the Registry.
  await page.getByRole("button",{name:"Save follow-up changes"}).click();
  await expect(hubDialog).toContainText("2026-11-15");
  await expect(hubDialog).toContainText("11:15");
  await hubDialog.getByRole("button",{name:"Close record details"}).click();
  await expect(page.getByText("Area / size range")).toBeVisible();
  await expect(page.getByText("SR / guidance rate")).toBeVisible();
  await expect(page.getByText("Market value / rate")).toBeVisible();
  await page.getByRole("checkbox",{name:/Property Sale/}).check();
  await expect(page.getByText("1 matching records")).toBeVisible();
  const primaryGroups=page.locator(".ax-hub-checklist").filter({hasText:"Primary WhatsApp group"});
  const followGroups=page.locator(".ax-hub-checklist").filter({hasText:"Follow-up WhatsApp group"});
  await expect(primaryGroups.getByText("QA Primary Group")).toBeVisible();
  await expect(primaryGroups.getByText("QA Follow-up Group")).toHaveCount(0);
  await expect(followGroups.getByText("QA Follow-up Group")).toBeVisible();
  await expect(followGroups.getByText("QA Primary Group")).toHaveCount(0);
  await page.getByRole("button",{name:"Clear all filters"}).click();
  await expect(page.getByText("17 matching records")).toBeVisible();
  await openSection("Follow-up Registry");
  await expect(page.getByRole("heading",{name:"Follow-up Registry"})).toBeVisible();
  await expect(page.locator(".ax-followup-banner .banner-aside strong")).toContainText("17");
  await expect(page.getByText("QA appointment · Property Sale",{exact:true}).first()).toBeVisible();
  await expect(page.getByText("15 Nov 2026").first()).toBeVisible();
  await expect(page.getByText("11:15").first()).toBeVisible();
  await expect(page.getByText("QA Primary Group").first()).toBeVisible();
  await expect(page.getByText("QA Follow-up Group").first()).toBeVisible();
  await expect(page.getByRole("checkbox",{name:"QA Follow-up Contact · Broker"})).toBeVisible();
  await expect(page.getByRole("checkbox",{name:"QA Primary Contact · Owner"})).toBeVisible();
  await expect(page.getByRole("checkbox",{name:"QA Primary Group"})).toBeVisible();
  await expect(page.getByRole("checkbox",{name:"QA Follow-up Group"})).toBeVisible();
  await page.getByRole("checkbox",{name:"Property Sale",exact:true}).check();
  await expect(page.locator(".ax-followup-export__head span")).toContainText("1 entries");
  await expect(page.getByText("QA appointment · Property Sale",{exact:true}).first()).toBeVisible();
  await expect(page.getByText("QA appointment · Property Loans",{exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Clear all filters"}).click();
  await expect(page.locator(".ax-followup-export__head span")).toContainText("17 entries");
});


test("desktop and mobile: Property Sharing is a dedicated first-class ownership workspace", async ({ page }) => {
  const seed={
    properties:[{
      id:"qa-shared-property-01",title:"QA Co-owned Bengaluru Apartment",module:"Sharing Property",
      location:"Bengaluru, Karnataka",value:"18000000",status:"Registered",contact:"QA Owner One",
      primaryContactId:"qa-owner-one",targetDeadline:"2026-12-20",nextFollowUpDate:"2026-12-15",
      nextAction:"Collect certified deed copy",notes:"Browser-only ownership workspace seed.",
      createdAt:"2026-12-01T09:00:00.000Z",surveyNumber:"BBMP-PID-QA-01",ownershipDetails:"Co-owned apartment",
      areaValue:"1200",areaUnit:"sq ft",dimensions:"30 x 40 ft",ratePerUnit:"15000",
      moduleData:{
        propertyType:"Apartment",sharingArrangement:"Co-ownership",sharingRatioPreset:"60:40",
        transferInstrument:"Sale Deed",deedNumber:"QA/REG/2026/001",registrationDate:"2026-11-30",
        transferStatus:"Registered",registeredDeedValue:"15000000",marketValue:"18000000",
        mortgageType:"No mortgage",loanArrangement:"No loan",encumbranceStatus:"None identified",
        settlementStatus:"Paid",settlementAmount:"200000",
        __shareAllocations:JSON.stringify([
          {contactId:"qa-owner-one",sharePercent:"60"},
          {contactId:"qa-owner-two",sharePercent:"40"}
        ]),
        __contact_currentOwner:"qa-owner-one",__contact_incomingOwner:"qa-owner-two",
        __contact_coOwner:"qa-owner-two",__contact_legalCounsel:"qa-lawyer"
      }
    }],
    contacts:[
      {id:"qa-owner-one",name:"QA Owner One",phone:"9000000001",role:"Current owner",notes:""},
      {id:"qa-owner-two",name:"QA Owner Two",phone:"9000000002",role:"Incoming co-owner",notes:""},
      {id:"qa-lawyer",name:"QA Conveyance Lawyer",phone:"9000000003",role:"Legal counsel",notes:""}
    ]
  };
  await page.addInitScript(data=>{
    localStorage.setItem("axivestra.workspaceMode","local");
    localStorage.setItem("estateflow.properties",JSON.stringify(data.properties));
    localStorage.setItem("estateflow.contacts",JSON.stringify(data.contacts));
    localStorage.setItem("estateflow.tasks",JSON.stringify([]));
  },seed);
  await page.goto("/");
  const mobile=(page.viewportSize()?.width||1440)<=720;
  if(mobile)await page.getByRole("button",{name:"Open menu"}).click();
  await expect(page.locator(".nav-list").getByRole("button",{name:"Property Sharing",exact:true})).toHaveCount(0);
  await page.getByTestId("module-directory-Sharing Property").click();
  await expect(page.getByRole("heading",{name:"Property Sharing",level:1})).toBeVisible();
  const workspace=page.locator(".ax-sharing-workspace");
  await expect(workspace).toBeVisible();
  await expect(workspace.locator(".ax-sharing-property-card")).toHaveCount(1);
  const card=workspace.locator(".ax-sharing-property-card").first();
  await expect(card).toContainText("QA Co-owned Bengaluru Apartment");
  await expect(card).toContainText("QA Owner One");
  await expect(card).toContainText("QA Owner Two");
  await expect(card).toContainText("60%");
  await expect(card).toContainText("40%");
  await expect(card).toContainText("Sale Deed");
  await expect(card).toContainText("QA/REG/2026/001");
  await expect(card.getByRole("img",{name:/100.00 percent/})).toBeVisible();
  await expect(workspace.getByRole("heading",{name:"Owner-by-property register"})).toBeVisible();
  await expect(workspace.locator(".ax-sharing-ledger-wrap")).toContainText("QA Owner One");
  await workspace.getByRole("button",{name:/Allocation needs review/}).click();
  await expect(workspace.locator(".ax-sharing-property-card")).toHaveCount(0);
  await workspace.getByRole("button",{name:/All properties/}).click();
  await expect(workspace.locator(".ax-sharing-property-card")).toHaveCount(1);
  await card.getByRole("button",{name:"Inspect property"}).click();
  await expect(card).toContainText("Registered deed value");
  await expect(card).toContainText("Stamp duty & registration");
  await card.getByRole("button",{name:"Edit ownership"}).click();
  const editor=page.getByRole("dialog",{name:/Edit property record|Edit record|Add property record/i});
  await editor.getByRole("navigation",{name:"Record form steps"}).getByRole("button",{name:"Step 5: Review"}).click();
  await expect(editor.getByText("OWNERSHIP SHARE ALLOCATION")).toBeVisible();
  await editor.getByRole("button",{name:"Cancel",exact:true}).click();
  if(mobile){
    const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }
});


test("Overview, Contacts, Financials and Follow-up Registry expose their domain-specific insight experiences", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Understand assets, capital and exposure/i })).toBeVisible();
  const overview = page.getByRole("region", { name: "Portfolio operating pulse" });
  await expect(overview).toBeVisible();
  await expect(overview.getByRole("heading", { name: "Portfolio command deck" })).toBeVisible();
  await expect(overview.getByRole("heading", { name: "Six-month cashflow" })).toBeVisible();
  await expect(overview.getByRole("heading", { name: "Where records sit" })).toBeVisible();
  await expect(overview.getByRole("heading", { name: "Work requiring movement" })).toBeVisible();

  const openWorkspace = async (name: string) => {
    if ((page.viewportSize()?.width || 1440) <= 720) {
      const menu = page.getByRole("button", { name: "Open menu" });
      if (await menu.isVisible()) await menu.click();
    }
    await page.locator(".nav-list").getByRole("button", { name, exact: true }).click();
  };

  await openWorkspace("Contacts");
  await expect(page.getByRole("region", { name: "Contact relationship intelligence" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "People and saved connections" })).toBeVisible();

  await openWorkspace("Financials");
  const flow = page.getByRole("region", { name: "Recorded transaction flow" });
  await expect(flow).toBeVisible();
  await flow.getByRole("button", { name: "Transaction types" }).click();
  await expect(flow.getByRole("button", { name: "Transaction types" })).toHaveAttribute("aria-pressed", "true");
  await flow.getByRole("button", { name: "Monthly movement" }).click();
  await expect(flow.getByRole("button", { name: "Monthly movement" })).toHaveAttribute("aria-pressed", "true");

  await openWorkspace("Follow-up Registry");
  await expect(page.getByRole("heading", { name: "Every commitment. Every person. One register." })).toBeVisible();
  await page.getByRole("button", { name: "Timeline", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Follow-up timeline" })).toBeVisible();
  await page.getByRole("button", { name: "Calendar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Follow-up calendar" })).toBeVisible();
  await page.getByRole("button", { name: "Person", exact: true }).click();
});

test("Overview quick access is grouped, responsive and touch-friendly", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Understand assets, capital and exposure/i })).toBeVisible();
  const section = page.getByRole("region", { name: "Dashboard quick access" });
  await expect(section.getByRole("heading", { name: "Quick access" })).toBeVisible();
  const shortcuts = section.getByRole("navigation", { name: "Quick access" });
  await expect(shortcuts.getByRole("button")).toHaveCount(6);
  const targetHeights = await shortcuts.getByRole("button").evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height));
  expect(targetHeights.every(height => height >= 44)).toBeTruthy();
  if ((page.viewportSize()?.width || 1440) <= 720) {
    const overflow = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }
});

test("desktop and mobile: JSON import merges a legacy module record and persists it after reload", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("axivestra.workspaceMode","local");
    // Playwright init scripts run on every navigation, including page.reload().
    // Seed an empty test workspace once; never wipe the imported record on reload.
    if (!localStorage.getItem("axivestra.qa-json-import-seeded")) {
      localStorage.setItem("estateflow.properties",JSON.stringify([]));
      localStorage.setItem("estateflow.contacts",JSON.stringify([]));
      localStorage.setItem("estateflow.whatsappGroups",JSON.stringify([]));
      localStorage.setItem("estateflow.tasks",JSON.stringify([]));
      localStorage.setItem("axivestra.qa-json-import-seeded","1");
    }
  });
  await page.goto("/");
  const mobile=(page.viewportSize()?.width||1440)<=720;
  const openSettings=async()=>{
    if(mobile) await page.getByRole("button",{name:"Open menu"}).click();
    await page.locator(".sidebar-bottom").getByRole("button",{name:"Settings"}).click();
  };
  const openHousingLoan=async()=>{
    if(mobile) await page.getByRole("button",{name:"Open menu"}).click();
    await page.getByTestId("module-directory-Housing Loan").click();
  };
  await openSettings();
  page.on("dialog",async dialog=>{
    if(dialog.type()==="confirm") await dialog.accept();
    else await dialog.dismiss();
  });
  const chooserPromise=page.waitForEvent("filechooser");
  await page.getByRole("button",{name:"Import / merge JSON"}).click();
  const chooser=await chooserPromise;
  const backup={
    format:"AXIVESTRA_WORKSPACE_BACKUP",
    schemaVersion:4,
    exportedAt:"2026-12-12T00:00:00.000Z",
    collections:{
      properties:[{
        id:"qa-json-home-loan",title:"Imported JSON Home Loan record",module:"Home Loan",
        location:"Bengaluru",value:"12500000",status:"Active",contact:"QA importer",
        createdAt:"2026-12-12T00:00:00.000Z",surveyNumber:"QA-HL-01",
        ownershipDetails:"QA import fixture",areaValue:"1200",areaUnit:"sq ft",
        dimensions:"",ratePerUnit:"",notes:"Imported through the Settings JSON workflow",moduleData:{}
      }],
      contacts:[],whatsappGroups:[],tasks:[],financials:[],riskRecords:[],
      approvalRequests:[],auditEvents:[],customModules:[],capitalIntelligence:[],documents:[]
    },
    preferences:{}
  };
  await chooser.setFiles({
    name:"axivestra-legacy-module-import.json",
    mimeType:"application/json",
    buffer:Buffer.from(JSON.stringify(backup))
  });
  await expect(page.getByRole("status")).toContainText("Imported 1 records across");
  await expect.poll(() => page.evaluate(() => {
    const rows=JSON.parse(localStorage.getItem("estateflow.properties") || "[]");
    return rows.some((row: { id?: string }) => row.id === "qa-json-home-loan");
  })).toBe(true);
  await openHousingLoan();
  const workbench=page.locator(".ax-module-workbench");
  await expect(workbench).toBeVisible();
  await expect(workbench).toContainText("Imported JSON Home Loan record");
  await expect(workbench).toContainText("1"); 
  await page.reload();
  await openHousingLoan();
  await expect(page.locator(".ax-module-workbench")).toContainText("Imported JSON Home Loan record");
});



test("desktop and mobile: Settings jump navigation exposes data, device and audit controls", async ({ page }) => {
  await page.goto("/");
  const mobile=(page.viewportSize()?.width||1440)<=720;
  if(mobile) await page.getByRole("button",{name:"Open menu"}).click();
  await page.locator(".sidebar-bottom").getByRole("button",{name:"Settings"}).click();
  const nav=page.getByRole("navigation",{name:"Settings sections"});
  await expect(nav).toBeVisible();
  const dataLink=nav.getByRole("link",{name:"Records & backups"});
  const deviceLink=nav.getByRole("link",{name:"Device & WhatsApp"});
  const auditLink=nav.getByRole("link",{name:"Audit history"});
  await expect(dataLink).toHaveAttribute("href","#settings-data");
  await expect(deviceLink).toHaveAttribute("href","#settings-device");
  await expect(auditLink).toHaveAttribute("href","#settings-audit");
  await dataLink.click();
  await expect(page.locator("#settings-data")).toBeInViewport();
  await expect(page.getByRole("button",{name:"Export all modules to Excel"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Export full workspace JSON"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Import / merge JSON"})).toBeVisible();
  await expect(page.locator(".ax-settings-metric")).toHaveCount(11);
  await expect(page.getByRole("heading",{name:"Excel reporting & workspace backup"})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Import & merge workspace"})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Document file vault"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Export document vault"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Import document vault"})).toBeVisible();
  await deviceLink.click();
  await expect(page.locator("#settings-device")).toBeInViewport();
  await auditLink.click();
  await expect(page.locator("#settings-audit")).toBeInViewport();
  await expect(page.getByRole("button",{name:"Export audit log"})).toBeVisible();
});

 
test("desktop and mobile: ten supplied visual concepts have working previews and controls", async ({ page }) => {
  await page.goto("/");
  const mobile=(page.viewportSize()?.width||1440)<=720;
  const centerForMobileInteraction = async (locator) => locator.evaluate(element => {
    const header = document.querySelector(".topbar");
    const dock = document.querySelector(".ax-mobile-dock");
    const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
    const dockTop = dock && getComputedStyle(dock).display !== "none"
      ? dock.getBoundingClientRect().top
      : window.innerHeight;
    const safeCenter = (Math.max(12, headerBottom + 14) + Math.min(window.innerHeight - 12, dockTop - 14)) / 2;
    const rect = element.getBoundingClientRect();
    const delta = rect.top + rect.height / 2 - safeCenter;
    // AXIVESTRA intentionally uses smooth document scrolling. Browser acceptance
    // must position touch targets instantly so the fixed header/dock cannot cover
    // them while Playwright waits for stability.
    if (Math.abs(delta) > 1) {
      window.scrollTo({ top: window.scrollY + delta, behavior: "instant" });
    }
  });
  if(mobile) await page.getByRole("button",{name:"Open menu"}).click();
  await page.locator(".nav-list").getByRole("button",{name:"UI Experience Studio",exact:true}).click();
  await page.getByRole("button",{name:"Visual concepts",exact:true}).click();
  const selector=page.getByRole("navigation",{name:"Visual experiment selector"});
  await expect(selector.getByRole("button")).toHaveCount(10);
  const open=async(name:string)=>{
    const option=selector.getByRole("button",{name:new RegExp(name,"i")});
    if(mobile){
      await centerForMobileInteraction(option);
      await option.tap();
    }else{
      await option.click();
    }
    await expect(page.getByRole("heading",{name,level:4})).toBeVisible();
  };
  await open("Particle scatter");
  await expect(page.locator(".ax-cc-particle-canvas")).toBeVisible();
  await expect(page.getByRole("slider",{name:"Particle point density"})).toBeVisible();
  await open("Blueprint reveal");
  await expect(page.getByRole("slider",{name:"Blueprint to finished building reveal"})).toBeVisible();
  await open("Gravity page");
  await page.getByRole("button",{name:"Apply gravity"}).click();
  await expect(page.locator(".ax-cc-gravity-sheet")).toHaveClass(/dropped/);
  await page.getByRole("button",{name:"Restore preview"}).click();
  await open("Exploded view");
  await expect(page.locator(".ax-cc-explode-scroll")).toBeVisible();
  await page.locator(".ax-cc-explode-scroll").evaluate(el=>{el.scrollTop=120;el.dispatchEvent(new Event("scroll"));});
  await expect(page.locator(".ax-cc-scroll-instruction")).toContainText("%");
  await open("Jelly scroll");
  await page.getByRole("button",{name:"Bend cards"}).click();
  await expect(page.locator(".ax-cc-jelly-strip")).toHaveClass(/squish/);
  await open("Page road");
  await page.getByRole("button",{name:"Drive through preview"}).click();
  await expect(page.locator(".ax-cc-road-scene")).toHaveClass(/driving/);
  await open("Flavor spin");
  await page.locator(".ax-cc-flavour-scroll").evaluate(el=>{el.scrollLeft=el.clientWidth;el.dispatchEvent(new Event("scroll"));});
  await expect(page.locator(".ax-cc-flavour-stage")).toHaveAttribute("data-flavour","berry");
  await open("Photo tunnel");
  await page.getByRole("button",{name:"Move through gallery"}).click();
  await expect(page.locator(".ax-cc-tunnel")).toHaveClass(/advancing/);
  await open("Spiral gallery");
  await page.getByRole("button",{name:"Rotate spiral"}).click();
  await expect(page.locator(".ax-cc-spiral")).toHaveClass(/rotating/);
  await open("Letter portal");
  await page.getByRole("slider",{name:"Letter portal scroll progress"}).fill("80");
  await expect(page.locator(".ax-cc-portal-copy")).toContainText("80%");
  await page.getByRole("button",{name:"Reset experiments"}).click();
});
