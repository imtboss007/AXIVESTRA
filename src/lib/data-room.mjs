export const DATA_ROOM_DOCUMENT_CATEGORIES = Object.freeze(["corporate","legal","financial","cap_table","commercial","technology_ip","team","regulatory","tax","banking","other"]);
export const DATA_ROOM_SENSITIVITY = Object.freeze(["public","internal","confidential","highly_confidential"]);
export const DATA_ROOM_DOCUMENT_STATUSES = Object.freeze(["draft","received","in_review","verified","issue","superseded"]);
export const DATA_ROOM_REQUEST_STATUSES = Object.freeze(["requested","received","satisfied","issue","waived"]);
export const DATA_ROOM_PRIORITIES = Object.freeze(["low","normal","high","urgent"]);
const clean = value => String(value ?? "").trim();
const validDate = value => { const text=clean(value); if(!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false; const date=new Date(text+"T00:00:00.000Z"); return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10)===text; };
const companies = records => records.filter(row => row?.kind==="entity" && ["startup","company"].includes(clean(row.entityType)));
const documentRows = records => records.filter(row => row?.kind==="data_room_document");
const requestRows = records => records.filter(row => row?.kind==="data_room_request");
export function findDataRoomDocument(records=[], input={}) {
 const key=clean(input.title).toLocaleLowerCase(), groupId=clean(input.documentGroupId), version=Number(input.versionNumber||1);
 return documentRows(records).find(row=>row.companyEntityId===clean(input.companyEntityId) && (groupId?row.documentGroupId===groupId:clean(row.title).toLocaleLowerCase()===key) && Number(row.versionNumber||1)===version)||null;
}
export function nextDataRoomVersion(records=[], documentId="") {
 const source=documentRows(records).find(row=>row.id===documentId);
 if(!source) return {issues:["Choose an existing document record."],result:null};
 const group=source.documentGroupId||source.id;
 const versions=documentRows(records).filter(row=>row.documentGroupId===group);
 const latest=versions.slice().sort((a,b)=>Number(b.versionNumber||1)-Number(a.versionNumber||1)||clean(b.createdAt).localeCompare(clean(a.createdAt)))[0]||source;
 const versionNumber=versions.reduce((max,row)=>Math.max(max,Number.isSafeInteger(Number(row.versionNumber))?Number(row.versionNumber):1),0)+1;
 return {issues:[],result:{companyEntityId:latest.companyEntityId,documentGroupId:group,previousVersionId:latest.id,versionNumber,versionLabel:String(versionNumber)+".0",title:latest.title,category:latest.category,sensitivity:latest.sensitivity,status:"draft",documentDate:"",expiryDate:"",owner:latest.owner||"",evidenceRef:"",notes:"New version based on "+clean(latest.versionLabel||"version "+latest.versionNumber)+"; add the new evidence locator."}};
}
export function validateDataRoomDocument(input, records=[]) {
 const issues=[], companyId=clean(input?.companyEntityId);
 if(!companies(records).some(row=>row.id===companyId)) issues.push("Choose an existing canonical startup or company.");
 if(!clean(input?.title)) issues.push("Document title is required.");
 if(clean(input?.title).length>240) issues.push("Document title is limited to 240 characters.");
 if(!DATA_ROOM_DOCUMENT_CATEGORIES.includes(clean(input?.category))) issues.push("Choose a supported document category.");
 if(!DATA_ROOM_SENSITIVITY.includes(clean(input?.sensitivity))) issues.push("Choose a supported sensitivity label.");
 if(!DATA_ROOM_DOCUMENT_STATUSES.includes(clean(input?.status||"draft"))) issues.push("Choose a supported document status.");
 if(!clean(input?.versionLabel)||clean(input?.versionLabel).length>80) issues.push("A version label of up to 80 characters is required.");
 if(input?.versionNumber!==undefined&&(!Number.isSafeInteger(Number(input.versionNumber))||Number(input.versionNumber)<1)) issues.push("Version number must be a positive whole number.");
 if(clean(input?.documentDate)&&!validDate(input.documentDate)) issues.push("Document date must be a valid calendar date.");
 if(clean(input?.expiryDate)&&!validDate(input.expiryDate)) issues.push("Expiry date must be a valid calendar date.");
 if(clean(input?.documentDate)&&clean(input?.expiryDate)&&validDate(input.documentDate)&&validDate(input.expiryDate)&&input.expiryDate<input.documentDate) issues.push("Expiry date cannot be earlier than the document date.");
 if(["in_review","verified"].includes(clean(input?.status))&&!clean(input?.evidenceRef)) issues.push("Add an evidence locator before a document can enter review or be verified.");
 for(const field of ["owner","evidenceRef","notes"]) if(clean(input?.[field]).length>4000) issues.push(field+" is limited to 4,000 characters.");
 if(findDataRoomDocument(records,input)) issues.push("This document version already exists. Add a new version instead of overwriting history.");
 return [...new Set(issues)];
}
export function validateDataRoomRequest(input, records=[]) {
 const issues=[];
 if(!companies(records).some(row=>row.id===clean(input?.companyEntityId))) issues.push("Choose an existing canonical startup or company.");
 if(!clean(input?.title)) issues.push("Request title is required.");
 if(clean(input?.title).length>240) issues.push("Request title is limited to 240 characters.");
 if(!DATA_ROOM_DOCUMENT_CATEGORIES.includes(clean(input?.category))) issues.push("Choose a supported document category.");
 if(!DATA_ROOM_PRIORITIES.includes(clean(input?.priority))) issues.push("Choose a supported priority.");
 if(!DATA_ROOM_REQUEST_STATUSES.includes(clean(input?.status||"requested"))) issues.push("Choose a supported request status.");
 if(!validDate(input?.requestedAt)) issues.push("Requested date must be a valid calendar date.");
 if(clean(input?.dueDate)&&!validDate(input.dueDate)) issues.push("Due date must be a valid calendar date.");
 if(clean(input?.dueDate)&&validDate(input.requestedAt)&&validDate(input.dueDate)&&input.dueDate<input.requestedAt) issues.push("Due date cannot be earlier than requested date.");
 if(clean(input?.status)==="satisfied") {
  const linked=documentRows(records).find(row=>row.id===clean(input?.documentId)&&row.companyEntityId===clean(input?.companyEntityId)&&clean(row.evidenceRef));
  if(!linked) issues.push("A satisfied request must link to a document record with an evidence locator.");
 }
 if(clean(input?.status)==="waived"&&!clean(input?.reviewNotes)) issues.push("A waiver requires reviewer notes.");
 for(const field of ["owner","notes","reviewNotes"]) if(clean(input?.[field]).length>4000) issues.push(field+" is limited to 4,000 characters.");
 return [...new Set(issues)];
}
export function summarizeDataRoom(records=[], companyEntityId="", asOfDate=new Date().toISOString().slice(0,10)) {
 const docs=documentRows(records).filter(row=>row.companyEntityId===companyEntityId), requests=requestRows(records).filter(row=>row.companyEntityId===companyEntityId);
 const active=requests.filter(row=>!["satisfied","waived"].includes(clean(row.status)));
 return {
  documentCount:docs.length, documentGroups:new Set(docs.map(row=>clean(row.documentGroupId||row.id))).size,
  verifiedCount:docs.filter(row=>row.status==="verified"&&clean(row.evidenceRef)).length,
  missingEvidenceCount:docs.filter(row=>!clean(row.evidenceRef)).length,
  requestCount:requests.length, openRequestCount:active.length,
  overdueRequestCount:active.filter(row=>validDate(row.dueDate)&&row.dueDate<asOfDate).length,
  satisfiedRequestCount:requests.filter(row=>row.status==="satisfied").length,
  waivedRequestCount:requests.filter(row=>row.status==="waived").length
 };
}
export function assessDataRoomReadiness(records=[], companyEntityId="") {
 const docs=documentRows(records).filter(row=>row.companyEntityId===companyEntityId), requests=requestRows(records).filter(row=>row.companyEntityId===companyEntityId);
 const open=requests.filter(row=>!["satisfied","waived"].includes(clean(row.status))), missing=docs.filter(row=>!clean(row.evidenceRef)), issues=[];
 if(!docs.length) issues.push("No document records have been registered.");
 if(open.length) issues.push(open.length+" document requests remain open.");
 if(missing.length) issues.push(missing.length+" registered document records have no evidence locator.");
 return {complete:docs.length>0&&open.length===0&&missing.length===0,documentCount:docs.length,openRequestCount:open.length,missingEvidenceCount:missing.length,issues};
}
