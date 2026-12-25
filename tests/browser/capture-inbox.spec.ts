import { test, expect } from "@playwright/test";

test("Capture Inbox captures a synopsis, suggests destinations and saves it locally", async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    localStorage.setItem("axivestra.workspaceMode", "local");
  });
  await page.goto("/");

  if (testInfo.project.name === "mobile-chromium") {
    await page.getByRole("button", { name: "Open menu" }).click();
  }
  const sidebarCapture = page.getByRole("button", { name: "Capture Inbox", exact: true });
  await expect(sidebarCapture).toBeVisible();
  await sidebarCapture.click();

  const dialog = page.getByRole("dialog", { name: "AXIVESTRA Capture Inbox" });
  await expect(dialog.getByRole("heading", { name: "Capture Inbox" })).toBeVisible();
  const captureOverlay = page.locator(".ax-capture-overlay");
  await expect(captureOverlay).toHaveCSS("position", "fixed");
  await expect(captureOverlay).toHaveCSS("z-index", "100000");
  const overlayBox = await captureOverlay.boundingBox();
  const viewport = page.viewportSize();
  expect(overlayBox && viewport && overlayBox.width >= viewport.width - 1 && overlayBox.height >= viewport.height - 1).toBeTruthy();
  await expect(dialog.getByRole("button", { name: /Import WhatsApp export/ })).toBeVisible();
  await expect(dialog.getByRole("button", { name: /Analyze documents \/ create synopsis/ })).toBeVisible();

  const message = "Received a property synopsis for 12 acres near Bengaluru. The landowner proposes a joint venture. Project cost ₹85 crore and investor requirement ₹25 crore.";
  await dialog.getByLabel("Paste a message, meeting note or synopsis text").fill(message);
  await expect(dialog.locator(".ax-capture-classification")).toContainText("Property & Land");
  await expect(dialog.locator(".ax-capture-classification")).toContainText("Property Synopsis");
  await dialog.getByRole("button", { name: /Save capture/ }).click();

  const item = dialog.locator(".ax-capture-item").filter({ hasText: "Received a property synopsis for 12 acres near Bengaluru" });
  await expect(item).toBeVisible();
  await expect(item).toContainText("Property & Land");
  await expect(item).toContainText("₹85 crore");

  const stored = await page.evaluate(() => new Promise<{ count: number; source?: string; scopeId?: string; originalText?: string }>((resolve, reject) => {
    const request = indexedDB.open("axivestra-local-vault");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("captureItems")) {
        db.close();
        reject(new Error("Capture Inbox object store was not created."));
        return;
      }
      const transaction = db.transaction("captureItems", "readonly");
      const getAll = transaction.objectStore("captureItems").getAll();
      getAll.onsuccess = () => {
        const rows = getAll.result as Array<{ source?: string; scopeId?: string; originalText?: string }>;
        db.close();
        resolve({ count: rows.length, source: rows[0]?.source, scopeId: rows[0]?.scopeId, originalText: rows[0]?.originalText });
      };
      getAll.onerror = () => { db.close(); reject(getAll.error); };
    };
  }));
  expect(stored.count).toBe(1);
  expect(stored.source).toBe("manual");
  expect(stored.scopeId).toBe("local-device");
  expect(stored.originalText).toContain("₹85 crore");

  if (testInfo.project.name === "mobile-chromium") {
    const overflow = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }
});
