import {test,expect} from "@playwright/test";

async function openStudio(page){
  await page.goto("/");
  await expect(page.getByRole("heading",{name:/Understand assets, capital and exposure/i})).toBeVisible();
  if((page.viewportSize()?.width||1440)<=720) await page.getByRole("button",{name:"Open menu"}).click();
  await page.getByRole("button",{name:/UI Experience Studio/}).click();
  await expect(page.getByRole("heading",{name:"UI / UX / Motion Studio"})).toBeVisible();
}

test("desktop: theme presets, local persistence, motion and VFX controls work",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="desktop-chromium","Desktop interaction path.");
  await openStudio(page);
  await expect(page.locator(".ax-theme-choice")).toHaveCount(4);
  await expect(page.locator("html")).toHaveAttribute("data-ax-theme","night-marine");
  await expect(page.locator("body")).toHaveCSS("background-color","rgb(11, 20, 32)");
  await expect(page.locator(".ax-theme-choice").first().locator(".ax-theme-swatches i")).toHaveCount(4);
  await page.getByRole("button",{name:/Explore all 26 styles/}).click();
  await expect(page.locator(".ax-theme-choice")).toHaveCount(26);
  await page.getByRole("button",{name:/Cyberpunk/}).click();
  await expect(page.locator("html")).toHaveAttribute("data-ax-theme","cyberpunk");
  await expect(page.locator("body")).toHaveCSS("background-color","rgb(9, 13, 25)");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-ax-theme","cyberpunk");
  await openStudio(page);
  await page.getByRole("button",{name:/Motion/}).click();
  const sliders=page.getByRole("slider");
  await expect(sliders).toHaveCount(2);
  await sliders.nth(0).fill("0");
  await expect(sliders.nth(0)).toHaveValue("0");
  const reduce=page.getByRole("checkbox",{name:/Reduce motion/});
  await reduce.check();
  await expect(page.locator("html")).toHaveAttribute("data-ax-reduced-motion","true");
  await page.getByRole("button",{name:/VFX/}).click();
  await page.getByRole("button",{name:/Particle field/}).click();
  await expect(page.locator("canvas.axvfx-particles")).toBeVisible();
  await page.getByRole("button",{name:/Reset/}).click();
  await expect(page.locator("html")).toHaveAttribute("data-ax-theme","night-marine");
  await expect(page.locator("html")).toHaveAttribute("data-ax-reduced-motion","false");
});

test("mobile: studio collapses responsively and controls remain usable",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="mobile-chromium","Mobile interaction path.");
  await page.setViewportSize({width:390,height:844});
  await openStudio(page);
  await expect(page.locator(".ax-studio-layout")).toBeVisible();
  await expect(page.locator(".ax-theme-choice")).toHaveCount(4);
  await page.getByRole("button",{name:/Explore all 26 styles/}).click();
  await expect(page.locator(".ax-theme-choice")).toHaveCount(26);
  await page.getByRole("button",{name:/Swiss \/ editorial/}).click();
  await expect(page.locator("html")).toHaveAttribute("data-ax-theme","swiss-editorial");
  await page.getByRole("button",{name:/Motion/}).click();
  await page.getByRole("checkbox",{name:/Reduce motion/}).check();
  await expect(page.locator("html")).toHaveAttribute("data-ax-reduced-motion","true");
  await page.getByRole("button",{name:/VFX/}).click();
  await page.getByRole("button",{name:/Holographic/}).click();
  await expect(page.locator(".ax-vfx-hologram")).toBeVisible();
  const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
