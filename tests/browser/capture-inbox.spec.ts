import { test, expect } from "@playwright/test";

test("Capture Inbox captures a synopsis, suggests destinations and saves it locally", async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    localStorage.setItem("axivestra.workspaceMode", "local");
  });
  await page.goto("/");

  const openCapture = page.getByRole("button", { name: "Open Capture Inbox" });
  await expect(openCapture).toBeVisible();
  await openCapture.click();

  const dialog = page.getByRole("dialog", { name: "AXIVESTRA Capture Inbox" });
  await expect(dialog.getByRole("heading", { name: "Capture Inbox" })).toBeVisible();

  const message = "Received a property synopsis for 12 acres near Bengaluru. The landowner proposes a joint venture. Project cost ₹85 crore and investor requirement ₹25 crore.";
  await dialog.getByLabel("Paste a message, meeting note or synopsis text").fill(message);
  await expect(dialog.locator(".ax-capture-classification")).toContainText("Property & Land");
  await expect(dialog.locator(".ax-capture-classification")).toContainText("Property Synopsis");
  await dialog.getByRole("button", { name: /Save capture/ }).click();

  const item = dialog.locator(".ax-capture-item").filter({ hasText: "Received a property synopsis for 12 acres near Bengaluru" });
  await expect(item).toBeVisible();
  await expect(item).toContainText("Property & Land");
  await expect(item).toContainText("₹85 crore");

  if (testInfo.project.name === "mobile-chromium") {
    const overflow = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }
});
