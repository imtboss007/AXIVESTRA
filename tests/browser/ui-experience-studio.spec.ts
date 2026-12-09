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
  await expect(sliders).toHaveCount(3);
  await sliders.nth(0).fill("0");
  await expect(sliders.nth(0)).toHaveValue("0");
  await sliders.nth(1).fill("180");
  const speedDuration=await page.locator("html").evaluate(el=>getComputedStyle(el).getPropertyValue("--ax-motion-duration").trim());
  expect(speedDuration).toBe("100ms");
  const duration=page.getByRole("slider",{name:"Preview duration"});
  await duration.fill("450");
  await expect(duration).toHaveValue("450");
  await page.getByLabel("Preview easing").selectOption("ease-out");
  await page.getByLabel("Preview direction").selectOption("right");
  await page.getByLabel("Preview trigger").selectOption("focus");
  const preview=page.locator(".ax-motion-demo");
  await preview.focus();
  const orbit=preview.locator(".ax-motion-orbit");
  await expect(orbit).toHaveCSS("animation-name","ax-motion-enter");
  const fromX=await orbit.evaluate(el=>getComputedStyle(el).getPropertyValue("--ax-demo-from-x").trim());
  expect(fromX).toBe("28px");
  await page.getByLabel("Enable motion preview").uncheck();
  await expect(orbit).toHaveCSS("animation-name","none");
  await page.getByLabel("Enable motion preview").check();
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
  const tooSmall=await page.locator(".ax-experience-studio button:visible").evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {label:node.getAttribute("aria-label")||node.textContent?.trim(),width:r.width,height:r.height};}).filter(r=>r.width<44||r.height<44));
  expect(tooSmall).toEqual([]);
  const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});


test("desktop: all 19 UX principles expose working interaction examples",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="desktop-chromium","Desktop interaction path.");
  await openStudio(page);
  await page.getByRole("button",{name:/19 Principles/}).click();
  await expect(page.getByRole("heading",{name:"19 UX principles"})).toBeVisible();
  await expect(page.locator(".ax-principle-card")).toHaveCount(19);
  await page.getByRole("button",{name:"Increase sample counter"}).click();
  await expect(page.locator(".ax-principle-number")).toHaveText("1,285");
  await page.getByRole("button",{name:"Replay sequence"}).click();
  await expect(page.locator(".ax-stagger-row")).toHaveClass(/play/);
  await page.getByRole("button",{name:"Open / close detail"}).click();
  await expect(page.locator(".ax-shared-demo")).toHaveClass(/expanded/);
  await page.getByRole("button",{name:"Expand related details"}).click();
  await expect(page.locator(".ax-morph-demo")).toHaveClass(/open/);
  await page.getByRole("button",{name:"Run real staged demo"}).click();
  await expect(page.locator(".ax-stage-track")).toHaveAttribute("aria-label","Demo stage 1 of 3");
  await expect(page.getByText("Stage 1 of 3")).toBeVisible();
  await page.getByRole("button",{name:"Preview consequence"}).click();
  await expect(page.locator(".ax-anticipation-demo")).toContainText("mark the record for review");
  await page.getByRole("button",{name:"Change sample record"}).click();
  await expect(page.locator(".ax-change-demo")).toContainText("In review");
  await page.getByRole("button",{name:"Complete demo task"}).click();
  await expect(page.locator(".ax-completion-demo")).toContainText("Completed");
  await page.getByRole("button",{name:/Motion/}).click();
  await page.getByRole("checkbox",{name:/Reduce motion/}).check();
  await page.getByRole("button",{name:/19 Principles/}).click();
  await expect(page.locator(".ax-principles-grid")).toBeVisible();
  const missingLabels=await page.locator(".ax-principle-card").evaluateAll(cards=>cards.filter(card=>!card.querySelector(".ax-principle-meta strong")?.textContent?.trim()||!card.querySelector(".ax-principle-demo")).length);
  expect(missingLabels).toBe(0);
});

test("mobile: 19 principles remain readable and horizontally scrollable without page overflow",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="mobile-chromium","Mobile interaction path.");
  await page.setViewportSize({width:390,height:844});
  await openStudio(page);
  await page.getByRole("button",{name:/19 Principles/}).click();
  await expect(page.locator(".ax-principle-card")).toHaveCount(19);
  const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.locator(".ax-fling-demo").focus();
  await page.getByRole("button",{name:"Increase sample counter"}).click();
  await expect(page.locator(".ax-principle-number")).toHaveText("1,285");
});
