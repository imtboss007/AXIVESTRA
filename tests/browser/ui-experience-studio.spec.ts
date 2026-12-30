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
  await expect(page.locator(".ax-theme-choice")).toHaveCount(26);
  await expect(page.locator("html")).toHaveAttribute("data-ax-theme","night-marine");
  await expect(page.locator("body")).toHaveCSS("background-color","rgb(237, 242, 245)");
  await expect(page.locator(".ax-theme-choice").first().locator(".ax-theme-swatches i")).toHaveCount(4);
  await page.getByRole("button",{name:/Show curated styles/}).click();
  await expect(page.locator(".ax-theme-choice")).toHaveCount(4);
  await expect(page.getByRole("button",{name:/Explore all 26 styles/})).toHaveAttribute("aria-expanded","false");
  await page.getByRole("button",{name:/Explore all 26 styles/}).click();
  await expect(page.locator(".ax-theme-choice")).toHaveCount(26);
  const cyberpunk=page.getByRole("button",{name:/Cyberpunk/});
  await cyberpunk.scrollIntoViewIfNeeded();
  await cyberpunk.click();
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
  await page.getByRole("button",{name:/Generative force field/}).click();
  await expect(page.locator("canvas.axvfx-generative-field")).toBeVisible();
  await page.getByRole("button",{name:"Attract",exact:true}).click();
  await expect(page.getByRole("button",{name:"Attract",exact:true})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("slider",{name:"Field intensity"}).fill("80");
  await expect(page.getByRole("slider",{name:"Field intensity"})).toHaveValue("80");
  await page.getByRole("button",{name:/Particle morph/}).click();
  const morphCanvas=page.locator("canvas.axvfx-particle-morph");
  await expect(morphCanvas).toBeVisible();
  const morphControls=page.getByRole("group",{name:"Particle morph target"});
  await morphControls.getByRole("button",{name:"Grid",exact:true}).click();
  await expect(morphCanvas).toHaveAttribute("data-shape","grid");
  await expect(morphCanvas).toHaveAttribute("data-reduced-motion","true");
  await expect(morphControls.getByRole("button",{name:"Grid",exact:true})).toHaveAttribute("aria-pressed","true");
  await morphControls.getByRole("button",{name:"Wave",exact:true}).click();
  await expect(morphCanvas).toHaveAttribute("data-shape","wave");

  await page.getByRole("button",{name:/Reference Register/}).click();
  await expect(page.getByRole("heading",{name:/462 mixed source references/})).toBeVisible();
  await page.getByRole("searchbox",{name:/Search the library/}).fill("Particle morphing");
  await expect(page.locator(".ax-technique-card")).toHaveCount(1);
  await expect(page.locator(".ax-technique-card")).toContainText("EXISTING CAPABILITY");
  await page.getByRole("button",{name:/Reset/}).click();
  await expect(page.locator("html")).toHaveAttribute("data-ax-theme","night-marine");
  await expect(page.locator("html")).toHaveAttribute("data-ax-reduced-motion","false");
});

test("mobile: studio collapses responsively and controls remain usable",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="mobile-chromium","Mobile interaction path.");
  await page.setViewportSize({width:390,height:844});
  await openStudio(page);
  await expect(page.locator(".ax-studio-layout")).toBeVisible();
  await expect(page.locator(".ax-theme-choice")).toHaveCount(26);
  await page.getByRole("button",{name:/Show curated styles/}).click();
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




test("desktop: six creative-reference effects work and respect in-app reduced motion",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="desktop-chromium","Desktop creative-effects interaction path.");
  await openStudio(page);
  await page.getByRole("button",{name:/19 Principles/}).click();
  const effects=page.getByRole("region",{name:"Creative effects prototypes"});
  await expect(effects.locator(".ax-effects-grid article")).toHaveCount(6);

  const spiral=effects.locator(".ax-effect-spiral");
  await spiral.click();
  await expect(spiral).toHaveAttribute("aria-pressed","true");
  await expect(spiral).toHaveClass(/active/);

  const reveal=effects.locator(".ax-effect-reveal");
  await reveal.focus();
  const revealBefore=await reveal.evaluate(el=>Number.parseFloat(getComputedStyle(el).getPropertyValue("--px")));
  await reveal.press("ArrowRight");
  const revealAfter=await reveal.evaluate(el=>Number.parseFloat(getComputedStyle(el).getPropertyValue("--px")));
  expect(revealAfter).toBeGreaterThan(revealBefore);

  await expect(effects.locator(".ax-effect-gallery span")).toHaveCount(6);
  const zeroGravity=effects.locator(".ax-effect-float");
  await zeroGravity.click();
  await expect(zeroGravity).toHaveAttribute("aria-pressed","true");
  await expect(zeroGravity).toHaveClass(/active/);
  const spatial=effects.locator(".ax-effect-3d");
  await spatial.click();
  await expect(spatial).toHaveAttribute("aria-pressed","true");
  await expect(spatial).toHaveClass(/active/);
  const hologram=effects.locator(".ax-effect-hologram");
  await hologram.click();
  await expect(hologram).toHaveAttribute("aria-pressed","true");
  await expect(hologram).toHaveClass(/active/);

  await page.getByRole("button",{name:/Motion/}).click();
  await page.getByRole("checkbox",{name:/Reduce motion/}).check();
  await page.getByRole("button",{name:/19 Principles/}).click();
  const reducedEffects=page.getByRole("region",{name:"Creative effects prototypes"});
  for (const selector of [".ax-effect-spiral",".ax-effect-float",".ax-effect-3d",".ax-effect-hologram"]) {
    const control=reducedEffects.locator(selector);
    await control.click();
    await expect(control).toHaveAttribute("aria-pressed","true");
    await expect(control).not.toHaveClass(/active/);
  }
});



test("desktop: all twelve navigation patterns expose working destinations and search",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="desktop-chromium","Desktop navigation interaction path.");
  await openStudio(page);
  await page.getByRole("button",{name:/19 Principles/}).click();
  const lab=page.getByRole("region",{name:"Navigation pattern interaction lab"});
  const picker=lab.getByRole("navigation",{name:"Choose navigation pattern"});
  await expect(picker.getByRole("button")).toHaveCount(20);

  const patterns=[
    ["morph","Morphing navigation"],
    ["top","Top morphing navigation"],
    ["bottom","Bottom morphing navigation"],
    ["layered","Layered drawer"],
    ["right","Right-side drawer"],
    ["serif","Serif side drawer"],
    ["diagonal","Diagonal full-screen"],
    ["push","Push-down drawer"],
    ["pill","Floating pill"],
    ["search","Bottom search"],
    ["minimal","Minimal top morph"],
    ["page","Page-drop navigation"]
  ];
  for(const [id,label] of patterns){
    const choice=picker.getByRole("button",{name:label,exact:true});
    await choice.click();
    await expect(lab.locator(".ax-nav-stage")).toHaveAttribute("data-pattern",id);
    await expect(choice).toHaveAttribute("aria-pressed","true");
  }

  await picker.getByRole("button",{name:"Morphing navigation",exact:true}).click();
  await lab.locator(".ax-nav-morph-trigger").click();
  await lab.locator(".ax-nav-morph-menu").getByRole("button",{name:"Documents",exact:true}).click();
  await expect(lab.locator(".ax-nav-preview-content h4")).toHaveText("Documents");

  for(const label of ["Top morphing navigation","Minimal top morph"]){
    await picker.getByRole("button",{name:label,exact:true}).click();
    await lab.locator(".ax-nav-topbar").getByRole("button",{name:"Documents",exact:true}).click();
    await expect(lab.locator(".ax-nav-preview-content h4")).toHaveText("Documents");
  }
  await picker.getByRole("button",{name:"Bottom morphing navigation",exact:true}).click();
  await lab.locator(".ax-nav-bottom").getByRole("button",{name:"Documents",exact:true}).click();
  await expect(lab.locator(".ax-nav-preview-content h4")).toHaveText("Documents");

  for(const [id,label] of patterns.filter(([id])=>["layered","right","serif","diagonal","push","page"].includes(id))){
    await picker.getByRole("button",{name:label,exact:true}).click();
    const open=lab.locator(".ax-nav-open");
    await open.click();
    const drawer=lab.locator(".ax-nav-drawer");
    await expect(drawer).toHaveClass(/open/);
    await expect(open).toHaveAttribute("aria-expanded","true");
    await drawer.getByRole("button",{name:"Documents",exact:true}).click();
    await expect(lab.locator(".ax-nav-preview-content h4")).toHaveText("Documents");
    await expect(drawer).not.toHaveClass(/open/);
    await expect(open).toHaveAttribute("aria-expanded","false");
  }

  await picker.getByRole("button",{name:"Floating pill",exact:true}).click();
  await lab.locator(".ax-nav-floating").getByRole("button",{name:"Properties",exact:true}).click();
  await expect(lab.locator(".ax-nav-preview-content h4")).toHaveText("Properties");

  await picker.getByRole("button",{name:"Bottom search",exact:true}).click();
  await lab.getByRole("button",{name:"Open bottom search",exact:true}).click();
  const search=lab.getByRole("searchbox",{name:"Search destinations"});
  await search.fill("Doc");
  const results=lab.getByRole("listbox",{name:"Navigation search results"});
  await expect(results.getByRole("option")).toHaveCount(1);
  await expect(results.getByRole("option",{name:"Documents"})).toBeVisible();
  await results.getByRole("option",{name:"Documents"}).click();
  await expect(lab.locator(".ax-nav-preview-content h4")).toHaveText("Documents");
  await expect(lab.locator(".ax-nav-searchbar")).toBeHidden();
});

test("mobile: all twelve navigation patterns remain touch-sized and searchable",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="mobile-chromium","Mobile navigation interaction path.");
  await page.setViewportSize({width:390,height:844});
  await openStudio(page);
  await page.getByRole("button",{name:/19 Principles/}).click();
  const lab=page.getByRole("region",{name:"Navigation pattern interaction lab"});
  const picker=lab.getByRole("navigation",{name:"Choose navigation pattern"});
  await expect(picker.getByRole("button")).toHaveCount(20);
  const heights=await picker.getByRole("button").evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().height));
  expect(heights.every(height=>height>=44)).toBeTruthy();

  await picker.getByRole("button",{name:"Page-drop navigation",exact:true}).click();
  await lab.getByRole("button",{name:"Open navigation",exact:true}).click();
  const drawer=lab.locator(".ax-nav-drawer");
  await expect(drawer).toHaveClass(/open/);
  await drawer.getByRole("button",{name:"Documents",exact:true}).click();
  await expect(lab.locator(".ax-nav-preview-content h4")).toHaveText("Documents");

  await picker.getByRole("button",{name:"Bottom search",exact:true}).click();
  await lab.getByRole("button",{name:"Open bottom search",exact:true}).click();
  await lab.getByRole("searchbox",{name:"Search destinations"}).fill("Pro");
  const results=lab.getByRole("listbox",{name:"Navigation search results"});
  await expect(results.getByRole("option",{name:"Properties"})).toBeVisible();
  await results.getByRole("option",{name:"Properties"}).click();
  await expect(lab.locator(".ax-nav-preview-content h4")).toHaveText("Properties");
  const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});


test("desktop: eight additional Image 8 navigation concepts are interactive and reduced-motion safe",async({page},testInfo)=>{
 test.skip(testInfo.project.name!=="desktop-chromium","Desktop navigation extension checks.");
 await openStudio(page);await page.getByRole("button",{name:/19 Principles/}).click();
 const lab=page.getByRole("region",{name:"Navigation pattern interaction lab"});
 const picker=lab.getByRole("navigation",{name:"Choose navigation pattern"});
 const choose=async(label:string)=>{const item=picker.getByRole("button",{name:label,exact:true});await item.click();await expect(item).toHaveAttribute("aria-pressed","true");};
 await choose("Shrinking-on-scroll");
 const scroll=lab.getByRole("region",{name:"Scroll region for shrinking navigation"});
 await scroll.evaluate(el=>{el.scrollTop=0;});
 await expect(scroll.locator(".ax-nav-shrink-header")).not.toHaveClass(/compact/);
 await scroll.evaluate(el=>{el.scrollTop=70;el.dispatchEvent(new Event("scroll"));});
 await expect(scroll.locator(".ax-nav-shrink-header")).toHaveClass(/compact/);
 await choose("Grow-into-menu");
 await lab.getByRole("button",{name:"Grow into workspace menu"}).click();
 await expect(lab.getByRole("navigation",{name:"Expanded workspace destinations"})).toBeVisible();
 await lab.getByRole("navigation",{name:"Expanded workspace destinations"}).getByRole("button",{name:"Documents"}).click();
 await expect(lab.locator(".ax-nav-preview-content h4")).toHaveText("Documents");
 await choose("Swipe between tabs");
 const tablist=lab.getByRole("tablist",{name:"Swipe between preview tabs"});
 await tablist.getByRole("tab",{name:"Portfolio"}).click();
 await tablist.getByRole("tab",{name:"Portfolio"}).press("ArrowRight");
 await expect(tablist.getByRole("tab",{name:"Signals"})).toHaveAttribute("aria-selected","true");
 await lab.locator(".ax-nav-swipe-tabs").dispatchEvent("pointerdown",{pointerId:1,pointerType:"touch",clientX:260,clientY:150});
 await lab.locator(".ax-nav-swipe-tabs").dispatchEvent("pointerup",{pointerId:1,pointerType:"touch",clientX:180,clientY:152});
 await expect(tablist.getByRole("tab",{name:"Timeline"})).toHaveAttribute("aria-selected","true");
 await choose("Animated navigation icons");
 const iconNav=lab.getByRole("navigation",{name:"Animated navigation icon preview"});
 await iconNav.getByRole("button",{name:"Documents"}).click();
 await expect(iconNav.getByRole("button",{name:"Documents"})).toHaveAttribute("aria-pressed","true");
 await choose("Push-over drawer");
 await lab.getByRole("button",{name:"Open navigation"}).click();
 const pushOver=lab.locator(".ax-nav-drawer.push-over");
 await expect(pushOver).toHaveClass(/open/);
 await expect(lab.locator(".ax-nav-preview-page")).toHaveClass(/pushed-over/);
 await pushOver.getByRole("button",{name:"Documents"}).click();
 await expect(lab.locator(".ax-nav-preview-content h4")).toHaveText("Documents");
 await expect(pushOver).toHaveAttribute("aria-hidden","true");
 await choose("Hold shortcuts");
 const hold=lab.getByRole("button",{name:/Press and hold for shortcuts/});
 const holdBox=await hold.boundingBox();
 await hold.dispatchEvent("pointerdown",{pointerId:7,pointerType:"mouse",clientX:holdBox!.x+20,clientY:holdBox!.y+20});
 await page.waitForTimeout(480);
 await hold.dispatchEvent("pointerup",{pointerId:7,pointerType:"mouse",clientX:holdBox!.x+20,clientY:holdBox!.y+20});
 await hold.dispatchEvent("click",{bubbles:true});
 await expect(lab.getByRole("navigation",{name:"Quick workspace shortcuts"})).toBeVisible();
 await lab.getByRole("navigation",{name:"Quick workspace shortcuts"}).getByRole("button",{name:"Search workspace"}).click();
 await expect(lab.getByRole("navigation",{name:"Quick workspace shortcuts"})).toBeHidden();
 await choose("Shrinking-on-scroll");
 await choose("Hold shortcuts");
 await hold.focus();await hold.press("Enter");
 await expect(lab.getByRole("navigation",{name:"Quick workspace shortcuts"})).toBeVisible();
 await page.keyboard.press("Escape");
 await expect(lab.getByRole("navigation",{name:"Quick workspace shortcuts"})).toBeHidden();
 await choose("Collapsing title");
 await lab.getByRole("button",{name:/Collapse workspace title/}).click();
 await expect(lab.getByRole("button",{name:/Expand workspace title/})).toHaveAttribute("aria-expanded","false");
 await choose("Swipe-back");
 const swipePanel=lab.getByRole("region",{name:"Local swipe-back preview panel"});
 await lab.getByRole("button",{name:"Properties",exact:true}).click();
 await lab.getByRole("button",{name:"Documents",exact:true}).click();
 await expect(lab.locator(".ax-nav-swipeback-bar strong")).toHaveText("Documents");
 await lab.getByRole("button",{name:"Back",exact:true}).click();
 await expect(lab.locator(".ax-nav-swipeback-bar strong")).toHaveText("Properties");
 const swipeBox=await swipePanel.boundingBox();
 await swipePanel.dispatchEvent("pointerdown",{pointerId:2,pointerType:"touch",clientX:swipeBox!.x+15,clientY:swipeBox!.y+100});
 await swipePanel.dispatchEvent("pointerup",{pointerId:2,pointerType:"touch",clientX:swipeBox!.x+120,clientY:swipeBox!.y+102});
 await expect(lab.locator(".ax-nav-swipeback-bar strong")).toHaveText("Overview");
 await expect(lab.locator(".ax-nav-swipeback-bar button")).toBeDisabled();
 await page.getByRole("button",{name:/Motion/}).click();
 await page.getByRole("checkbox",{name:/Reduce motion/}).check();
 await page.getByRole("button",{name:/19 Principles/}).click();
 await choose("Animated navigation icons");
 await iconNav.getByRole("button",{name:"Properties"}).click();
 await expect(iconNav.locator(".ax-nav-icon-glyph").first()).not.toHaveCSS("animation-name","ax-nav-icon-pop");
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


test("mobile: eight additional Image 8 navigation concepts stay touch-sized and overflow-free",async({page},testInfo)=>{
 test.skip(testInfo.project.name!=="mobile-chromium","Mobile navigation extension checks.");
 await page.setViewportSize({width:390,height:844});await openStudio(page);
 await page.getByRole("button",{name:/19 Principles/}).click();
 const lab=page.getByRole("region",{name:"Navigation pattern interaction lab"});
 const picker=lab.getByRole("navigation",{name:"Choose navigation pattern"});
 await expect(picker.getByRole("button")).toHaveCount(20);
 const heights=await picker.getByRole("button").evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().height));
 expect(heights.every(height=>height>=44)).toBeTruthy();
 const choose=async(label:string)=>{const item=picker.getByRole("button",{name:label,exact:true});await item.click();await expect(item).toHaveAttribute("aria-pressed","true");};
 await choose("Shrinking-on-scroll");
 const scroll=lab.getByRole("region",{name:"Scroll region for shrinking navigation"});
 await scroll.evaluate(el=>{el.scrollTop=70;el.dispatchEvent(new Event("scroll"));});
 await expect(scroll.locator(".ax-nav-shrink-header")).toHaveClass(/compact/);
 await choose("Grow-into-menu");
 await lab.getByRole("button",{name:"Grow into workspace menu"}).tap();
 await expect(lab.getByRole("navigation",{name:"Expanded workspace destinations"})).toBeVisible();
 await choose("Swipe between tabs");
 const tabs=lab.getByRole("tablist",{name:"Swipe between preview tabs"});
 await tabs.getByRole("tab",{name:"Overview"}).tap();
 await tabs.dispatchEvent("pointerdown",{pointerId:3,pointerType:"touch",clientX:280,clientY:100});
 await tabs.dispatchEvent("pointerup",{pointerId:3,pointerType:"touch",clientX:180,clientY:101});
 await expect(tabs.getByRole("tab",{name:"Portfolio"})).toHaveAttribute("aria-selected","true");
 await choose("Animated navigation icons");
 const iconNav=lab.getByRole("navigation",{name:"Animated navigation icon preview"});
 const small=await iconNav.getByRole("button").evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {width:r.width,height:r.height};}).filter(r=>r.width<44||r.height<44));
 expect(small).toEqual([]);
 await iconNav.getByRole("button",{name:"Documents"}).tap();
 await expect(iconNav.getByRole("button",{name:"Documents"})).toHaveAttribute("aria-pressed","true");
 await choose("Push-over drawer");
 await lab.getByRole("button",{name:"Open navigation"}).tap();
 const drawer=lab.locator(".ax-nav-drawer.push-over");
 await expect(drawer).toHaveClass(/open/);
 await drawer.getByRole("button",{name:"Documents"}).tap();
 await expect(lab.locator(".ax-nav-preview-content h4")).toHaveText("Documents");
 await choose("Hold shortcuts");
 await lab.getByRole("button",{name:/Press and hold for shortcuts/}).tap();
 await expect(lab.getByRole("navigation",{name:"Quick workspace shortcuts"})).toBeVisible();
 await choose("Collapsing title");
 await lab.getByRole("button",{name:/Collapse workspace title/}).tap();
 await expect(lab.getByRole("button",{name:/Expand workspace title/})).toBeVisible();
 await choose("Swipe-back");
 await lab.getByRole("button",{name:"Properties",exact:true}).tap();
 await lab.getByRole("button",{name:"Documents",exact:true}).tap();
 const panel=lab.getByRole("region",{name:"Local swipe-back preview panel"});
 const panelBox=await panel.boundingBox();
 await panel.dispatchEvent("pointerdown",{pointerId:4,pointerType:"touch",clientX:panelBox!.x+15,clientY:panelBox!.y+100});
 await panel.dispatchEvent("pointerup",{pointerId:4,pointerType:"touch",clientX:panelBox!.x+110,clientY:panelBox!.y+102});
 await expect(lab.locator(".ax-nav-swipeback-bar strong")).toHaveText("Properties");
 const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth);
 expect(overflow).toBeLessThanOrEqual(1);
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


test("desktop: background and surface lab controls change the preview and reset cleanly",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="desktop-chromium","Desktop visual-systems interaction path.");
  await openStudio(page);
  await page.getByRole("button",{name:/Backgrounds & surfaces/}).click();
  const lab=page.getByRole("region",{name:"Background, geometry and surface design lab"});
  await expect(lab).toBeVisible();
  const stage=lab.locator(".ax-vs-stage");
  await expect(stage).toHaveClass(/ax-vs-bg-mesh/);
  await lab.getByRole("button",{name:/Technical grid/}).click();
  await expect(stage).toHaveClass(/ax-vs-bg-grid/);
  await lab.getByRole("button",{name:/Aurora/}).click();
  await expect(stage).toHaveClass(/ax-vs-bg-aurora/);
  await lab.getByRole("button",{name:/Chamfered/}).click();
  await expect(lab.locator(".ax-vs-surface")).toHaveClass(/ax-vs-shape-cut/);
  await lab.getByRole("button",{name:"Blue accent"}).click();
  await expect(stage).toHaveCSS("--ax-vs-accent","#3568b8");
  await lab.getByRole("button",{name:"Bookmark preview"}).click();
  await expect(lab.getByRole("button",{name:"Remove bookmark"})).toHaveAttribute("aria-pressed","true");
  await lab.getByRole("button",{name:"Expand preview"}).click();
  await expect(lab.locator(".ax-vs-surface")).toHaveClass(/expanded/);
  await lab.getByRole("button",{name:/View sample details/}).click();
  await expect(lab.locator(".ax-vs-details")).toBeVisible();
  await lab.getByRole("button",{name:/Reset/}).click();
  await expect(stage).toHaveClass(/ax-vs-bg-mesh/);
  await expect(lab.locator(".ax-vs-surface")).toHaveClass(/ax-vs-shape-rounded/);
  await expect(lab.getByRole("button",{name:"Teal accent"})).toHaveAttribute("aria-pressed","true");
});

test("mobile: visual systems lab is touch-sized, responsive and reduced-motion safe",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="mobile-chromium","Mobile visual-systems interaction path.");
  await page.setViewportSize({width:390,height:844});
  await openStudio(page);
  await page.getByRole("button",{name:/Backgrounds & surfaces/}).click();
  const lab=page.getByRole("region",{name:"Background, geometry and surface design lab"});
  await expect(lab.locator(".ax-vs-stage")).toBeVisible();
  const tooSmall=await lab.locator("button:visible").evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {label:node.getAttribute("aria-label")||node.textContent?.trim(),width:r.width,height:r.height};}).filter(r=>r.width<44||r.height<44));
  expect(tooSmall).toEqual([]);
  await lab.getByRole("button",{name:/Technical grid/}).click();
  await lab.getByRole("button",{name:/Pill/}).click();
  await lab.getByRole("button",{name:"Brass accent"}).click();
  await page.getByRole("button",{name:/Motion/}).click();
  await page.getByRole("checkbox",{name:/Reduce motion/}).check();
  await page.getByRole("button",{name:/Backgrounds & surfaces/}).click();
  await expect(lab).toHaveClass(/is-reduced/);
  const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});



test("mobile: UX toolkit principles, practical patterns and preloaders are interactive",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="mobile-chromium","Mobile UX toolkit checks.");
  await page.setViewportSize({width:390,height:844});
  await openStudio(page);
  await page.getByRole("button",{name:/UX toolkit/}).click();

  await expect(page.getByRole("heading",{name:"Five UI principles"})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Ten design tips for better UX"})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Seven preloader directions"})).toBeVisible();

  await page.getByRole("button",{name:"Complete the shape"}).click();
  await expect(page.locator(".ax-uxt-closure-shape")).toHaveClass(/complete/);
  const tasks=page.locator(".ax-uxt-check input");
  await expect(tasks).toHaveCount(3);
  await tasks.first().check();
  await expect(page.locator(".ax-uxt-progress")).toContainText("1 of 3 steps");

  await page.locator(".ax-uxt-range input").fill("4");
  await expect(page.locator(".ax-uxt-total")).toContainText("₹74,000");
  await page.getByRole("textbox",{name:"Workspace title"}).fill("AXIVESTRA property intelligence");
  await expect(page.locator(".ax-uxt-live-preview")).toContainText("AXIVESTRA property intelligence");

  const search=page.getByRole("searchbox",{name:"Search destinations"});
  await search.fill("DOC");
  await expect(page.getByRole("option",{name:"Document vault"})).toBeVisible();

  await page.getByRole("textbox",{name:"Record title"}).fill("AB");
  await page.getByRole("button",{name:"Validate field"}).click();
  await expect(page.getByRole("alert")).toContainText("at least 4 characters");
  await page.getByRole("textbox",{name:"Record title"}).fill("Title approved");
  await page.getByRole("button",{name:"Validate field"}).click();
  await expect(page.getByRole("status").filter({hasText:"Looks good"})).toBeVisible();

  const address=page.getByRole("textbox",{name:"Location"});
  await address.fill("Beng");
  await expect(page.getByRole("option",{name:"Bengaluru, Karnataka"})).toBeVisible();
  await page.getByRole("option",{name:"Bengaluru, Karnataka"}).click();
  await expect(address).toHaveValue("Bengaluru, Karnataka");

  await page.getByRole("button",{name:"Replay Spinning cube preloader"}).click();
  await expect(page.locator(".ax-uxt-loader-preview.spinning-cube")).toHaveClass(/replay/);

  await page.getByRole("button",{name:/Visual concepts/}).click();
  const selector=page.getByRole("navigation",{name:"Visual experiment selector"});
  await expect(selector.getByRole("button")).toHaveCount(10);
  const spiral=selector.getByRole("button",{name:/Spiral gallery/i});
  await spiral.evaluate(element=>{
    element.scrollIntoView({block:"nearest",inline:"center",behavior:"instant"});
    const header=document.querySelector(".topbar"),dock=document.querySelector(".ax-mobile-dock");
    const headerBottom=header?.getBoundingClientRect().bottom??0;
    const dockTop=dock&&getComputedStyle(dock).display!=="none"?dock.getBoundingClientRect().top:window.innerHeight;
    const safeCenter=(Math.max(12,headerBottom+14)+Math.min(window.innerHeight-12,dockTop-14))/2;
    const rect=element.getBoundingClientRect();
    window.scrollTo({top:window.scrollY+rect.top+rect.height/2-safeCenter,behavior:"instant"});
  });
  await spiral.tap();
  await expect(page.getByRole("heading",{name:"Spiral gallery",level:4})).toBeVisible();
  await page.getByRole("button",{name:"Rotate spiral"}).tap();
  await expect(page.locator(".ax-cc-spiral")).toHaveClass(/rotating/);

  await page.getByRole("button",{name:/Motion/}).click();
  await page.getByRole("checkbox",{name:/Reduce motion/}).check();
  await page.getByRole("button",{name:/UX toolkit/}).click();
  await page.getByRole("button",{name:"Replay Hero drop preloader"}).click();
  await expect(page.locator(".ax-uxt-loader-preview.hero-drop .hero")).toHaveCSS("animation-name","none");
  await expect(page.locator(".ax-uxt-sticky-actions")).toHaveCSS("position","sticky");
  const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});


test("mobile: bottom quick-navigation bar follows the selected theme",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="mobile-chromium","Mobile dock theme contract.");
  await page.setViewportSize({width:390,height:844});
  await openStudio(page);
  const dock=page.locator(".ax-mobile-dock");
  await expect(dock).toBeVisible();
  await expect(dock.locator("button")).toHaveCount(5);
  const originalBackground=await dock.evaluate(el=>getComputedStyle(el).backgroundColor);
  const originalBorder=await dock.evaluate(el=>getComputedStyle(el).borderTopColor);
  await expect(page.locator(".ax-theme-choice")).toHaveCount(26);
  const cyberpunk=page.getByRole("button",{name:/Cyberpunk/});
  await cyberpunk.evaluate(element=>{
    const grid=element.closest(".ax-theme-grid");
    if(grid){
      const gridRect=grid.getBoundingClientRect();
      const itemRect=element.getBoundingClientRect();
      const itemCenter=grid.scrollTop+itemRect.top-gridRect.top+itemRect.height/2;
      grid.scrollTo({top:Math.max(0,itemCenter-grid.clientHeight/2),behavior:"instant"});
    }
    element.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});
    const header=document.querySelector(".topbar");
    const dock=document.querySelector(".ax-mobile-dock");
    const headerBottom=header?.getBoundingClientRect().bottom??0;
    const dockTop=dock&&getComputedStyle(dock).display!=="none"?dock.getBoundingClientRect().top:window.innerHeight;
    const safeTop=Math.max(12,headerBottom+12);
    const safeBottom=Math.max(safeTop+80,Math.min(window.innerHeight-12,dockTop-12));
    const safeCenter=(safeTop+safeBottom)/2;
    const rect=element.getBoundingClientRect();
    window.scrollTo({top:window.scrollY+rect.top+rect.height/2-safeCenter,behavior:"instant"});
  });
  await cyberpunk.tap();
  await expect(page.locator("html")).toHaveAttribute("data-ax-theme","cyberpunk");
  await expect.poll(()=>dock.evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe(originalBackground);
  await expect.poll(()=>dock.evaluate(el=>getComputedStyle(el).borderTopColor)).not.toBe(originalBorder);
  const dockColumns=await dock.evaluate(el=>getComputedStyle(el).gridTemplateColumns);
  expect(dockColumns.trim().split(" ").filter(Boolean)).toHaveLength(5);
  await dock.getByRole("button",{name:"Home"}).click();
  const active=dock.locator('button[aria-current="page"]');
  await expect(active).toBeVisible();
  const activeBackground=await active.evaluate(el=>getComputedStyle(el).backgroundColor);
  expect(activeBackground).not.toBe("rgba(0, 0, 0, 0)");
});
