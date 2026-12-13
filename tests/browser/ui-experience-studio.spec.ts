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
  await expect(page.locator("body")).toHaveCSS("background-color","rgb(11, 20, 32)");
  await expect(page.locator(".ax-theme-choice").first().locator(".ax-theme-swatches i")).toHaveCount(4);
  await page.getByRole("button",{name:/Show curated styles/}).click();
  await expect(page.locator(".ax-theme-choice")).toHaveCount(4);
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
  await expect(picker.getByRole("button")).toHaveCount(12);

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
  await expect(picker.getByRole("button")).toHaveCount(12);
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
