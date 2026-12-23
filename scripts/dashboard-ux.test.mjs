import assert from "node:assert/strict";
import fs from "node:fs";

const app = fs.readFileSync("src/App.tsx", "utf8");
const css = fs.readFileSync("src/styles.css", "utf8");
const overviewStart = app.indexOf('{active === "Overview" && !rangeSearch && <>');
const overviewEnd = app.indexOf('{active === "Intelligence Hub"', overviewStart);
assert.ok(overviewStart >= 0 && overviewEnd > overviewStart, "Overview route must exist as an independent section");
const overview = app.slice(overviewStart, overviewEnd);

assert.ok(overview.includes("ax-dashboard-summary"), "Overview must use the compact portfolio summary instead of a decorative hero");
assert.ok(!overview.includes('className="institutional-banner"'), "Overview must not use the oversized animated hero banner");
assert.ok(overview.includes('aria-label="Quick access"'), "Overview must expose clear quick navigation");
for (const target of ["All Properties", "Contacts", "Schedule & Tasks", "Financials", "Documents", "Sharing & Access"]) {
  assert.ok(overview.includes('go("' + target + '")'), "Missing quick access destination: " + target);
}
const workspaceDirectoryPosition = overview.indexOf('<section className="ax-dashboard-module-directory');
const portfolioPosition = overview.indexOf('<section className="ax-dashboard-portfolio"');
assert.ok(workspaceDirectoryPosition >= 0 && workspaceDirectoryPosition < portfolioPosition, "Asset workspace navigation must appear before deeper portfolio analytics to reduce scroll-to-workspace friction.");
assert.ok(overview.includes('<section className="ax-dashboard-portfolio"'), "Portfolio analytics must be visible on the main dashboard");
const portfolioStart=overview.indexOf('<section className="ax-dashboard-portfolio"');
const portfolioEnd=overview.indexOf("</section>",portfolioStart);
assert.ok(portfolioStart>=0 && portfolioEnd>portfolioStart && overview.slice(portfolioStart,portfolioEnd).includes("<PortfolioAnalytics"), "Visible dashboard portfolio section must render the analytics component");
assert.ok(overview.includes("<PortfolioAnalytics"), "Portfolio analytics must remain available");
assert.ok(overview.includes('className="ax-dashboard-portfolio"'), "Portfolio analytics must remain available in the overview.");
const advancedDisclosurePosition=overview.indexOf('<details className="ax-overview-advanced">');
assert.ok(portfolioPosition>=0 && advancedDisclosurePosition>portfolioPosition, "Deeper portfolio analytics must be behind a deliberate progressive disclosure.");
assert.ok(overview.includes('className="ax-overview-advanced ax-overview-advanced--operations"'), "The schedule, approval queue, quick access and operational panels must be grouped behind a second simple disclosure.");
assert.ok(overview.includes('<summary><span><strong>More work management & controls</strong>'), "The operational disclosure must explain what becomes available when opened.");
const directoryStart = overview.indexOf('<section className="ax-dashboard-module-directory');
const directoryEnd = overview.indexOf("</section>", directoryStart);
assert.ok(directoryStart >= 0 && directoryEnd > directoryStart, "The complete module directory must be a visible dashboard section");
const moduleDirectory = overview.slice(directoryStart, directoryEnd);
assert.ok(moduleDirectory.includes('role="region"') && moduleDirectory.includes('id="ax-dashboard-module-directory-title"'), "The module directory must have an accessible visible heading");
assert.ok(moduleDirectory.includes('data-testid={"dashboard-module-"+module.name}'), "Every configured module must have a dashboard entry");
assert.ok(moduleDirectory.includes('className="ax-module-card-grid"'), "Workspace directory must use a compact responsive card grid");
assert.ok(moduleDirectory.includes('className="ax-module-directory-card"'), "Every workspace must use the expressive, accessible module card component");
assert.ok(moduleDirectory.includes('className="ax-module-category-rail"'), "Workspace categories must be directly selectable without scrolling through every module group");
assert.ok(moduleDirectory.includes('aria-label="Search asset workspaces"'), "Workspace directory must provide dedicated local search");
assert.ok(moduleDirectory.includes('moduleDirectoryMoreCount>0'), "The directory must progressively reveal the remaining workspaces rather than rendering an endless list");
assert.ok(moduleDirectory.includes('data-testid="module-directory-more"'), "The directory must provide a real show-more action");
assert.ok(moduleDirectory.includes('moduleRecordCount(module.name)'), "Module cards must use actual saved-record counts, never fabricated metrics");
assert.ok(moduleDirectory.includes('data-accent={String(module.color||"mint").toLowerCase()}'), "Module cards must preserve their domain accent identity");
assert.ok(!moduleDirectory.includes('className="module-card enterprise-module-card"'), "The directory must not use repeated numbered icon cards");
assert.ok(!overview.includes('Browse all {modules.length} workspaces'), "The module directory must not be hidden behind a collapsed disclosure");
assert.ok(overview.includes("upcomingTasks") && overview.includes("approvalRequests"), "Upcoming work and approval queue must remain on the overview");
assert.ok(css.includes(".ax-dashboard-summary") && css.includes(".ax-dashboard-shortcuts") && css.includes(".ax-dashboard-disclosure"), "Dashboard compact UI styling must exist");
assert.ok(css.includes(".ax-dashboard-module-directory") && css.includes(".ax-mobile-dock"), "Visible module directory and shared mobile navigation must be styled");
assert.ok(css.includes(".ax-module-card-grid") && css.includes(".ax-module-directory-card"), "Distinctive module cards must have their own responsive visual system");
assert.ok(css.includes(".ax-module-category-rail") && css.includes(".ax-module-directory-search"), "Domain filters and directory search must be styled");
assert.ok(/@media\(max-width:720px\)[\s\S]*?\.ax-module-card-grid\{grid-template-columns:repeat\(2/.test(css), "Mobile module directory must use a compact two-column card layout");
assert.ok(/@media\s*\(max-width:\s*720px\)[\s\S]*?\.ax-dashboard-shortcuts/.test(css), "Quick access must have a mobile layout");
assert.ok(!/\.ax-dashboard-summary[\s\S]{0,1200}animation\s*:/.test(css), "Compact dashboard must not introduce decorative animation");

assert.ok(overview.includes('className="ax-dashboard-quick-access"'), "Quick access must be a visibly grouped dashboard section");
assert.ok(overview.includes('id="ax-dashboard-quick-access-title"'), "Quick access must have a visible heading");
for (const icon of ["LandPlot", "Users", "CalendarClock", "Calculator", "FileText", "Share2"]) {
  assert.ok(overview.includes("<" + icon), "Quick access must use a recognisable icon for " + icon);
}
const quickAccessButtons = css.match(/\.ax-modern-shell \.ax-dashboard-shortcuts button\s*\{([^}]+)\}/);
assert.ok(quickAccessButtons && /min-height:\s*44px/.test(quickAccessButtons[1]), "Dashboard quick-access controls must meet 44px minimum height on desktop and mobile");
assert.ok(css.includes(".ax-modern-shell .ax-dashboard-quick-access"), "Quick access must have its own layout and visual hierarchy");


console.log("AXIVESTRA compact dashboard UX contract passed.");


const primaryNavStart = app.indexOf('<nav className="nav-list" aria-label="Primary workspace navigation">');
const primaryNavEnd = app.indexOf("</nav>", primaryNavStart);
assert.ok(primaryNavStart >= 0 && primaryNavEnd > primaryNavStart, "Primary workspace navigation must have an accessible landmark name");
const primaryNav = app.slice(primaryNavStart, primaryNavEnd);
assert.ok(primaryNav.includes('aria-current={active === name ? "page" : undefined}'), "Primary navigation must expose the active route");

const moduleNavStart = app.indexOf('<nav className="ax-sidebar-module-list" aria-label="Asset workspaces">');
const moduleNavEnd = app.indexOf("</nav>", moduleNavStart);
assert.ok(moduleNavStart >= 0 && moduleNavEnd > moduleNavStart, "Module directory must be a separately named navigation landmark");
const moduleNav = app.slice(moduleNavStart, moduleNavEnd);
assert.ok(moduleNav.includes('aria-current={active===name?"page":undefined}'), "Module navigation must expose the active workspace");
assert.ok(app.includes('aria-current={active === "Settings" ? "page" : undefined}'), "Settings must expose its active route state");

function cssRule(selector) {
  const start = css.lastIndexOf(selector);
  if (start < 0) return "";
  const open = css.indexOf("{", start);
  const close = css.indexOf("}", open);
  return open >= 0 && close > open ? css.slice(open + 1, close) : "";
}
assert.ok(cssRule(".ax-modern-shell .nav-item").includes("min-height: 44px"), "Primary navigation controls must meet the 44px target floor");
for (const selector of [
  ".ax-modern-shell .ax-sidebar-module",
  ".ax-modern-shell .ax-sidebar-modules > summary",
  ".ax-modern-shell .ax-sidebar-add-custom-module"
]) {
  assert.ok(cssRule(selector).includes("min-height: 44px"), selector + " must meet the 44px target floor");
}
assert.ok(cssRule(".ax-modern-shell .menu-toggle,").includes("min-width: 44px") && cssRule(".ax-modern-shell .menu-toggle,").includes("min-height: 44px"), "Mobile menu controls must meet the 44px target floor");

assert.ok(app.includes('className="ax-asset-intelligence-tabs"') && app.includes('role="tab"'), "Asset Intelligence must present Overview, Workspaces and Insights as one coherent tabbed area.");
const primaryNavStartForTabs=app.indexOf("const navigation = [");
const primaryNavEndForTabs=app.indexOf("];",primaryNavStartForTabs);
const primaryNavForTabs=app.slice(primaryNavStartForTabs,primaryNavEndForTabs);
assert.ok(!primaryNavForTabs.includes('name: "Workspace Explorer"') && !primaryNavForTabs.includes('name: "Intelligence Hub"'), "Workspace Explorer and Intelligence Hub must not remain as separate primary-navigation entries.");
assert.ok(app.includes('data-testid="module-location-panel"') && app.includes('data-testid="module-gps-capture"'), "All module record creation must share the manual-address and GPS capture component.");
const gpsApplyStart=app.indexOf("const applyGpsPosition");
const gpsApplyEnd=app.indexOf("const captureGps",gpsApplyStart);
const gpsApplyBlock=app.slice(gpsApplyStart,gpsApplyEnd);
assert.ok(gpsApplyBlock.includes("moduleData:{") && gpsApplyBlock.includes("__gpsResolvedAddress") && !/\\blocation\\s*:/.test(gpsApplyBlock), "GPS reverse lookup must write metadata only and never overwrite a manually entered address.");
assert.ok(app.includes('update("location",gpsResolvedAddress)'), "A GPS-detected address may be copied into the manual field only by an explicit user action.");
assert.ok(app.includes('__gpsResolvedAddress') && app.includes('Use this address'), "The user must explicitly choose when to copy the GPS-detected address into the manual address field.");
assert.ok(app.includes('className="ax-workspace-browser"') && app.includes('workspaceExplorerFilteredModules'), "Workspace browsing must use the searchable card directory.");
assert.ok(app.includes('className="ax-intelligence-advanced-tools"') && app.includes('className="ax-overview-advanced"'), "Large analysis surfaces must be accessible through progressive disclosure.");
assert.ok(css.includes(".ax-record-location-panel") && css.includes(".ax-workspace-browser__grid") && css.includes(".ax-asset-intelligence-tabs"), "The simplified location and Asset Intelligence experiences must have dedicated desktop/mobile styling.");
