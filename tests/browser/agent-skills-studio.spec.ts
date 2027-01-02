import { test, expect } from "@playwright/test";

test("Agent Skills Studio exposes the reviewed catalogue and filters on desktop and mobile", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile-chromium";
  test.skip(!mobile && testInfo.project.name !== "desktop-chromium", "Agent Skills Studio acceptance runs on desktop and mobile Chromium.");

  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.locator(".app-shell.ax-modern-shell")).toBeVisible();

  if (mobile) await page.getByRole("button", { name: "Open menu" }).click();
  const navigation = page.getByRole("navigation", { name: "Primary workspace navigation" });
  await navigation.getByRole("button", { name: "Agent Skills" }).click();

  await expect(page.getByRole("heading", { name: "Agent Skills Studio" })).toBeVisible();
  await expect(page.locator(".ax-agent-skills__card")).toHaveCount(15);
  await expect(page.locator(".ax-agent-skills__workflow")).toHaveCount(5);
  await expect(page.getByText("Catalogued does not mean installed or connected.", { exact: true })).toBeVisible();

  const search = page.getByRole("searchbox", { name: "Search agent skills" });
  await search.fill("sprite stacking");
  const sprite = page.getByTestId("agent-skill-card-sprite-stacking");
  await expect(sprite).toBeVisible();
  await expect(sprite.getByText("Not verified", { exact: true })).toBeVisible();
  await expect(page.locator(".ax-agent-skills__card")).toHaveCount(1);

  await search.fill("");
  await page.getByRole("button", { name: "Visual & Video" }).click();
  await expect(page.locator(".ax-agent-skills__card")).toHaveCount(4);
  await expect(page.getByTestId("agent-skill-card-frontend-slides")).toBeVisible();
  await expect(page.getByTestId("agent-skill-card-shorts-studio")).toBeVisible();
});
