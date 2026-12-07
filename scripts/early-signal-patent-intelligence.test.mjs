import assert from "node:assert/strict";
import {
 validateEarlySignal, validatePatentRecord, validatePatentEvent,
 normalizeCrossrefWorks, normalizeEuropePmcResults, searchPublicResearch,
 buildPatentSearchLinks, findEarlySignalDuplicates, summarizeEarlySignalIntelligence
} from "../src/lib/early-signal-patent-intelligence.mjs";

const company={id:"co1",kind:"entity",entityType:"company",name:"Example Robotics"};
const base=[company];
const signal={id:"s1",kind:"early_signal",signalType:"research_publication",title:"Robotic manipulation for industrial inspection",observedAt:"2026-05-01",sourceName:"Crossref",sourceUrl:"https://doi.org/10.1234/example",externalId:"doi:10.1234/example",status:"unreviewed",relatedEntityId:"co1",summary:"Bibliographic metadata only"};
assert.deepEqual(validateEarlySignal(signal,base),[]);
assert.ok(validateEarlySignal({...signal,sourceUrl:"http://example.com"},base).some(x=>x.includes("HTTPS")));
assert.ok(validateEarlySignal({...signal,relatedEntityId:"missing"},base).some(x=>x.includes("canonical")));
const patent={id:"p1",kind:"patent_record",title:"Adaptive robotic inspection end effector",jurisdiction:"IN",publicationNumber:"IN202641000001",applicationNumber:"IN202641000001",applicant:"Example Robotics Pvt Ltd",inventors:"A. Inventor",priorityDate:"2025-01-15",filingDate:"2025-01-15",publicationDate:"2026-04-01",legalStatus:"published",sourceUrl:"https://patentscope.wipo.int/example",evidenceRef:"official-record:1",relatedEntityId:"co1",cpcCodes:"B25J"};
assert.deepEqual(validatePatentRecord(patent,base),[]);
assert.ok(validatePatentRecord({...patent,publicationNumber:""},base).length===0);
assert.ok(validatePatentRecord({...patent,priorityDate:"2025-02-30"},base).some(x=>x.includes("priorityDate")));
const event={id:"pe1",kind:"patent_event",patentRecordId:"p1",eventType:"published",eventDate:"2026-04-01",sourceName:"Patent Office",sourceUrl:"https://patentscope.wipo.int/example",evidenceRef:"gazette:1",newLegalStatus:"published"};
assert.deepEqual(validatePatentEvent(event,[...base,patent]),[]);
const crossref=normalizeCrossrefWorks({message:{items:[{DOI:"10.1/abc",title:["A new sensor"],author:[{given:"Ada",family:"Lovelace"}],published:{"date-parts":[[2025,4,3]]},URL:"https://doi.org/10.1/abc"}]}});
assert.equal(crossref.length,1);
assert.equal(crossref[0].externalId,"doi:10.1/abc");
assert.equal(crossref[0].publicationYear,2025);
assert.equal(crossref[0].publicationDate,"2025-04-03");
assert.match(crossref[0].observedAt,/^\d{4}-\d{2}-\d{2}$/);
assert.equal(crossref[0].summary,"");
const epmc=normalizeEuropePmcResults({resultList:{result:[{title:"Cell engineering advances",doi:"10.2/test",firstPublicationDate:"2024-02-03",authorString:"A One, B Two",journalTitle:"Example Journal"}]}});
assert.equal(epmc.length,1);
assert.equal(epmc[0].sourceUrl,"https://doi.org/10.2/test");
assert.equal(epmc[0].publicationDate,"2024-02-03");
assert.equal(epmc[0].summary,"");
let called=0;
const fetched=await searchPublicResearch("robotic inspection",{limit:3,fetchImpl:async url=>{called++;return {ok:true,json:async()=>url.includes("crossref")?{message:{items:[]}}:{resultList:{result:[]}}};}});
assert.equal(called,2);
assert.equal(fetched.results.length,0);
assert.equal(fetched.providers.length,2);
const partial=await searchPublicResearch("patent",{fetchImpl:async url=>{if(url.includes("crossref"))throw new Error("offline");return {ok:true,json:async()=>({resultList:{result:[]}})};}});
assert.equal(partial.providers.find(x=>x.provider==="crossref").ok,false);
assert.equal(buildPatentSearchLinks("robotic gripper").length,4);
assert.equal(findEarlySignalDuplicates(signal,[signal]).length,1);
const summary=summarizeEarlySignalIntelligence([signal,patent,event]);
assert.equal(summary.signalCount,1);
assert.equal(summary.patentCount,1);
assert.equal(summary.patentEvents,1);
console.log("Early signal and patent intelligence tests passed.");
