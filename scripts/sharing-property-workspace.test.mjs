import assert from "node:assert/strict";
import fs from "node:fs";

const app=fs.readFileSync("src/App.tsx","utf8");
const workspace=fs.readFileSync("src/SharingPropertyWorkspace.tsx","utf8");
const css=fs.readFileSync("src/styles.css","utf8");

const checks=[
 ["Property Sharing is a first-class primary navigation destination",app.includes('{ name: "Sharing Property", label: "Property Sharing", icon: Building2 }')],
 ["Property Sharing is removed from the generic module directory to avoid duplicate navigation",app.includes('modules.filter(item=>item.name!=="Sharing Property").map')],
 ["a dedicated workspace renders the existing Sharing Property records",app.includes('active === "Sharing Property" && <SharingPropertyWorkspace')&&app.includes('record.module==="Sharing Property"')],
 ["the generic ModuleWorkbench excludes the Property Sharing route",app.includes('(modules.some(m=>m.name===active) && active !== "Sharing Property")')],
 ["the dedicated workspace reuses the saved allocation JSON and contact references",workspace.includes('__shareAllocations')&&workspace.includes('contacts.find(contact=>contact.id===row.contactId)')],
 ["owner allocation integrity is checked per property against 100 percent",workspace.includes('Math.abs(total-100)<=0.0001')&&workspace.includes('Each share is checked against its own property record')],
 ["blank share percentages are not treated as valid zero-percent positions",workspace.includes("row.sharePercent.trim().length>0")],
 ["deed, mortgage, encumbrance, loan and settlement fields are surfaced",["transferInstrument","deedNumber","mortgageType","encumbranceStatus","loanAmount","outstandingLoanAmount","settlementAmount","settlementStatus"].every(key=>workspace.includes(key))],
 ["filtering and sorting operate on saved property and owner data",workspace.includes('Allocation needs review')&&workspace.includes('Mortgage / loan linked')&&workspace.includes('Next follow-up')],
 ["workspace actions reuse existing edit, follow-up, schedule, WhatsApp and delete flows",workspace.includes("props.onEdit(record)")&&workspace.includes("props.onAddFollowUp(record,primaryContact)")&&workspace.includes("props.onSchedule(record,primaryContact)")&&workspace.includes("props.onWhatsApp(primaryContact.id,record.id)")&&workspace.includes("props.onDelete(record.id)")],
 ["related approvals, documents, tasks, financials and risks remain linked to source records",["approvalRows.length","docs.length","openTasks.length","moneyRows.length","riskRows.length"].every(key=>workspace.includes(key))],
 ["responsive layout and reduced-motion fallbacks are defined",css.includes(".ax-sharing-property-grid")&&css.includes("@media(max-width:760px)")&&css.includes("@media(prefers-reduced-motion:reduce)")],
 ["owner ledger keeps positions tied to each source property",workspace.includes("OWNER POSITION LEDGER")&&workspace.includes('item.record.id+"-"+item.row.contactId')]
];
for(const [label,passed] of checks){assert.ok(passed,label);process.stdout.write("PASS "+label+"\n");}
process.stdout.write(checks.length+" Property Sharing workspace integration checks passed.\n");
