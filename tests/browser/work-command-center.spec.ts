import { test, expect } from "@playwright/test";

const day = (offset:number) => {
  const value = new Date();
  value.setDate(value.getDate()+offset);
  return value.toISOString().slice(0,10);
};

async function seedAndOpen(page:any) {
  await page.addInitScript(({overdue,today,upcoming,completed}) => {
    localStorage.setItem("axivestra.workspaceMode","local");
    localStorage.setItem("estateflow.properties",JSON.stringify([
      {id:"property-1",title:"Factory Unit",module:"Property Sale",location:"Bengaluru",value:"1 crore",status:"Active",contact:"Asha Rao",notes:"",createdAt:"",surveyNumber:"",ownershipDetails:"",areaValue:"",areaUnit:"sq ft",dimensions:"",ratePerUnit:"",moduleData:{}}
    ]));
    localStorage.setItem("estateflow.contacts",JSON.stringify([
      {id:"contact-1",name:"Asha Rao",phone:"",role:"Lender",notes:""}
    ]));
    localStorage.setItem("estateflow.whatsappGroups",JSON.stringify([]));
    localStorage.setItem("estateflow.tasks",JSON.stringify([
      {id:"overdue-task",title:"Call lender about facility",date:overdue,time:"10:00",type:"Call",property:"Factory Unit",propertyId:"property-1",contactId:"contact-1",contactName:"Asha Rao",notes:"Confirm revised terms",done:false,priority:"High",nextAction:"Request updated sanction terms"},
      {id:"today-task",title:"Review title documents",date:today,time:"14:00",type:"Review",property:"Factory Unit",propertyId:"property-1",contactId:"contact-1",contactName:"Asha Rao",notes:"",done:false,priority:"Normal"},
      {id:"upcoming-task",title:"Prepare lender meeting pack",date:upcoming,time:"11:00",type:"Meeting",property:"",notes:"",done:false,priority:"Low"},
      {id:"completed-task",title:"Send initial checklist",date:completed,time:"09:00",type:"Email",property:"",notes:"",done:true,priority:"Normal"}
    ]));
    localStorage.setItem("estateflow.capitalIntelligence",JSON.stringify([]));
  }, {overdue:day(-2),today:day(0),upcoming:day(5),completed:day(-3)});
  await page.goto("/");
  if((page.viewportSize()?.width||1440)<=720) await page.getByRole("button",{name:"Open menu"}).click();
  await page.locator(".nav-list").getByRole("button",{name:/Work Command Center/}).click();
  await expect(page.getByRole("heading",{name:"Work Command Center"})).toBeVisible();
}

test("desktop: Work Command Center filters, search, links and completion use existing AXIVESTRA tasks",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="desktop-chromium","Desktop interaction path.");
  await seedAndOpen(page);
  const metrics=page.locator(".ax-work-metrics article");
  await expect(metrics.nth(0).locator("strong")).toHaveText("3");
  await expect(metrics.nth(1).locator("strong")).toHaveText("1");
  await expect(metrics.nth(2).locator("strong")).toHaveText("1");
  await expect(metrics.nth(3).locator("strong")).toHaveText("1");
  const overdue=page.locator(".ax-work-card").filter({hasText:"Call lender about facility"});
  await expect(overdue).toContainText("Overdue");
  await expect(overdue).toContainText("Asha Rao");
  await overdue.getByRole("button",{name:"Complete"}).click();
  await expect(page.locator(".ax-work-card.is-done").filter({hasText:"Call lender about facility"})).toBeVisible();
  await page.getByRole("button",{name:/Today/}).click();
  await expect(page.locator(".ax-work-card")).toHaveCount(1);
  await expect(page.locator(".ax-work-card")).toContainText("Review title documents");
  await page.getByRole("button",{name:/Upcoming/}).click();
  await expect(page.locator(".ax-work-card")).toContainText("Prepare lender meeting pack");
  await page.locator(".ax-work-filters").getByRole("button",{name:/^All/}).click();
  await page.getByPlaceholder("Search tasks, records, contacts").fill("Asha Rao");
  await expect(page.locator(".ax-work-card")).toHaveCount(2);
  await page.getByPlaceholder("Search tasks, records, contacts").fill("no such task");
  await expect(page.getByText("No matching work")).toBeVisible();
});

test("mobile: Work Command Center remains readable without horizontal overflow",async({page},testInfo)=>{
  test.skip(testInfo.project.name!=="mobile-chromium","Mobile interaction path.");
  await page.setViewportSize({width:390,height:844});
  await seedAndOpen(page);
  await expect(page.locator(".ax-work-metrics article")).toHaveCount(4);
  await page.getByRole("button",{name:/Overdue/}).click();
  await expect(page.locator(".ax-work-card")).toHaveCount(1);
  await expect(page.locator(".ax-work-card")).toContainText("Call lender about facility");
  await page.getByRole("button",{name:"List view"}).click();
  await expect(page.locator(".ax-work-list .ax-work-card")).toHaveCount(1);
  const overflow=await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
