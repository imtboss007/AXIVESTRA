export const EARLY_SIGNAL_TYPES = Object.freeze([
  "patent_publication","research_publication","research_grant","government_programme","job_posting",
  "product_launch","technical_documentation","public_filing","startup_announcement","acquisition",
  "funding_announcement","open_source_activity","regulatory_update","other"
]);
export const EARLY_SIGNAL_STATUSES = Object.freeze(["unreviewed","watch","confirmed","dismissed"]);
export const PATENT_LEGAL_STATUSES = Object.freeze(["unknown","application_pending","published","granted","opposed","lapsed","expired","withdrawn"]);
export const PATENT_EVENT_TYPES = Object.freeze(["filed","published","granted","opposition_filed","opposition_resolved","assignment_recorded","lapsed","expired","withdrawn","status_corrected","other"]);
export const DISCOVERY_SOURCE_CATALOG = Object.freeze([
  {id:"crossref",name:"Crossref REST API",kind:"research_metadata",access:"public_api",auth:"none_or_mailto",automated:"permitted_with_rate_limits",licence:"Metadata terms and per-record content rights apply",url:"https://api.crossref.org/works"},
  {id:"europe_pmc",name:"Europe PMC REST API",kind:"research_metadata",access:"public_api",auth:"none_for_public_reads",automated:"permitted_via_api",licence:"Metadata and article-specific full-text licences are distinct",url:"https://www.ebi.ac.uk/europepmc/webservices/rest/search"},
  {id:"openalex",name:"OpenAlex",kind:"research_metadata",access:"public_api",auth:"API_key_required_under_current_policy",automated:"subject_to_current_api_terms",licence:"Metadata CC0; full-text PDFs retain their own licences",url:"https://api.openalex.org"},
  {id:"epo_ops",name:"EPO Open Patent Services",kind:"patent_data",access:"registered_api",auth:"OAuth_credentials_required",automated:"registered_use_subject_to_terms_and_quota",licence:"OPS data licence and fair-use limits apply",url:"https://www.epo.org/en/searching-for-patents/data/web-services/ops"},
  {id:"uspto_odp",name:"USPTO Open Data Portal",kind:"patent_data",access:"public_portal",auth:"depends_on_dataset_api",automated:"verify_current_endpoint_before_integration",licence:"Dataset-specific terms and attribution apply",url:"https://data.uspto.gov"},
  {id:"wipo_patentscope",name:"WIPO PATENTSCOPE",kind:"patent_data",access:"manual_public_search",auth:"none_for_manual_search",automated:"not_permitted",licence:"No automated queries, scraping, or bulk collection",url:"https://patentscope.wipo.int"},
  {id:"google_patents",name:"Google Patents",kind:"patent_search",access:"manual_public_search",auth:"none_for_manual_search",automated:"no_scraping_connector",licence:"Use as a discovery link; verify records at patent office sources",url:"https://patents.google.com"}
]);

const clean = value => String(value ?? "").trim();
const validDate = value => {
  const text = clean(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === text;
};
const validHttps = value => /^https:\/\//i.test(clean(value));
const rows = (records,kind) => records.filter(row=>row?.kind===kind);
const entity = (records,id) => rows(records,"entity").find(row=>row.id===clean(id));
const unique = issues => [...new Set(issues)];
const cap = (value,max) => clean(value).length<=max;

export function validateEarlySignal(input, records = []) {
  const issues=[];
  if(!EARLY_SIGNAL_TYPES.includes(clean(input?.signalType))) issues.push("Choose a supported early-signal category.");
  if(!clean(input?.title)) issues.push("Signal title is required.");
  if(!cap(input?.title,240)) issues.push("Signal title is limited to 240 characters.");
  if(!validDate(input?.observedAt)) issues.push("Observed/publication date must be a valid calendar date.");
  if(!validHttps(input?.sourceUrl)) issues.push("Use the original HTTPS source URL.");
  if(!clean(input?.sourceName)) issues.push("Source name is required.");
  if(!EARLY_SIGNAL_STATUSES.includes(clean(input?.status))) issues.push("Choose a supported review status.");
  if(input?.relatedEntityId && !entity(records,input.relatedEntityId)) issues.push("Linked entity must reference an existing canonical entity.");
  if(!cap(input?.summary,1200)||!cap(input?.notes,4000)) issues.push("Summary is limited to 1,200 characters and notes to 4,000 characters.");
  if(clean(input?.externalId).length>240) issues.push("External identifier is limited to 240 characters.");
  const externalId=clean(input?.externalId).toLowerCase();
  const sourceUrl=clean(input?.sourceUrl).toLowerCase();
  if(rows(records,"early_signal").some(row=>row.id!==input?.id && row.signalType===input?.signalType &&
      ((externalId && clean(row.externalId).toLowerCase()===externalId) || (sourceUrl && clean(row.sourceUrl).toLowerCase()===sourceUrl)))) {
    issues.push("This source item is already recorded in the same signal category.");
  }
  return unique(issues);
}

export function validatePatentRecord(input, records = []) {
  const issues=[];
  if(!clean(input?.title)) issues.push("Patent title is required.");
  if(!cap(input?.title,300)) issues.push("Patent title is limited to 300 characters.");
  if(!clean(input?.jurisdiction)||!cap(input?.jurisdiction,80)) issues.push("Patent jurisdiction is required and limited to 80 characters.");
  if(!clean(input?.publicationNumber) && !clean(input?.applicationNumber)) issues.push("Enter a publication number or application number.");
  if(!cap(input?.publicationNumber,100)||!cap(input?.applicationNumber,100)) issues.push("Patent numbers are limited to 100 characters.");
  if(!clean(input?.applicant)) issues.push("Applicant/assignee is required.");
  if(!PATENT_LEGAL_STATUSES.includes(clean(input?.legalStatus))) issues.push("Choose a supported legal-status value.");
  for(const field of ["priorityDate","filingDate","publicationDate","grantDate"]) if(clean(input?.[field])&&!validDate(input[field])) issues.push(field+" must be a valid calendar date.");
  if(!validDate(input?.priorityDate)) issues.push("Priority date is required.");
  if(!validHttps(input?.sourceUrl)) issues.push("Use an HTTPS patent-office or trusted source URL.");
  if(!clean(input?.evidenceRef)) issues.push("Patent evidence locator is required.");
  if(input?.relatedEntityId && !entity(records,input.relatedEntityId)) issues.push("Linked entity must reference an existing canonical entity.");
  if(!cap(input?.inventors,1000)||!cap(input?.cpcCodes,1000)||!cap(input?.familyId,120)||!cap(input?.claimsSummary,1600)||!cap(input?.notes,4000)) issues.push("Inventors/CPC codes/family ID/claims summary/notes exceed their field limits.");
  const jurisdiction=clean(input?.jurisdiction).toLowerCase();
  const publicationNumber=clean(input?.publicationNumber).toLowerCase();
  const applicationNumber=clean(input?.applicationNumber).toLowerCase();
  if(rows(records,"patent_record").some(row=>row.id!==input?.id && clean(row.jurisdiction).toLowerCase()===jurisdiction &&
      ((publicationNumber && clean(row.publicationNumber).toLowerCase()===publicationNumber) ||
       (applicationNumber && clean(row.applicationNumber).toLowerCase()===applicationNumber)))) issues.push("This patent identifier is already registered for the jurisdiction.");
  return unique(issues);
}

export function validatePatentEvent(input, records = []) {
  const issues=[];
  if(!rows(records,"patent_record").some(row=>row.id===clean(input?.patentRecordId))) issues.push("Select an existing patent record.");
  if(!PATENT_EVENT_TYPES.includes(clean(input?.eventType))) issues.push("Choose a supported patent lifecycle event.");
  if(!validDate(input?.eventDate)) issues.push("Patent event date must be a valid calendar date.");
  if(!clean(input?.sourceName)) issues.push("Patent-office/source name is required.");
  if(!validHttps(input?.sourceUrl)) issues.push("Use an HTTPS source URL for the patent event.");
  if(!clean(input?.evidenceRef)) issues.push("Patent event evidence locator is required.");
  if(input?.newLegalStatus && !PATENT_LEGAL_STATUSES.includes(clean(input.newLegalStatus))) issues.push("Choose a supported new legal status.");
  if(!cap(input?.notes,2000)) issues.push("Patent event notes are limited to 2,000 characters.");
  return unique(issues);
}

export function normalizeCrossrefWorks(payload = {}) {
  const items=Array.isArray(payload?.message?.items)?payload.message.items:[];
  return items.map(item=>{
    const title=Array.isArray(item.title)?clean(item.title[0]):"";
    const doi=clean(item.DOI);
    const dateParts=item.published?.["date-parts"]?.[0] || item["published-print"]?.["date-parts"]?.[0] || item["published-online"]?.["date-parts"]?.[0] || [];
    const year=Number(dateParts[0])||null;
    const authors=(item.author||[]).slice(0,8).map(author=>[author.given,author.family].filter(Boolean).join(" ")).filter(Boolean);
    const publicationDate=dateParts.length>=3?String(dateParts[0]).padStart(4,"0")+"-"+String(dateParts[1]).padStart(2,"0")+"-"+String(dateParts[2]).padStart(2,"0"):"";
    return {provider:"crossref",signalType:"research_publication",title,externalId:doi?("doi:"+doi):clean(item.URL),sourceName:"Crossref",sourceUrl:validHttps(item.URL)?item.URL:(doi?"https://doi.org/"+doi:"https://api.crossref.org/works"),observedAt:new Date().toISOString().slice(0,10),publicationYear:year,publicationDate,authors,containerTitle:Array.isArray(item["container-title"])?clean(item["container-title"][0]):"",summary:"",status:"unreviewed"};
  }).filter(item=>item.title && item.sourceUrl);
}

export function normalizeEuropePmcResults(payload = {}) {
  const items=Array.isArray(payload?.resultList?.result)?payload.resultList.result:[];
  return items.map(item=>{
    const pmid=clean(item.pmid),pmcid=clean(item.pmcid),doi=clean(item.doi);
    const externalId=doi?("doi:"+doi):pmid?("pmid:"+pmid):pmcid?("pmcid:"+pmcid):"";
    const sourceUrl=doi?"https://doi.org/"+doi:pmid?"https://pubmed.ncbi.nlm.nih.gov/"+pmid+"/":pmcid?"https://europepmc.org/articles/"+pmcid:"";
    const year=Number(item.firstPublicationDate?.slice(0,4)||item.pubYear)||null;
    return {provider:"europe_pmc",signalType:"research_publication",title:clean(item.title),externalId,sourceName:"Europe PMC",sourceUrl,observedAt:new Date().toISOString().slice(0,10),publicationYear:year,publicationDate:validDate(item.firstPublicationDate)?clean(item.firstPublicationDate):"",authors:clean(item.authorString).split(",").map(v=>v.trim()).filter(Boolean).slice(0,8),journal:clean(item.journalTitle),summary:"",status:"unreviewed"};
  }).filter(item=>item.title && validHttps(item.sourceUrl));
}

/** Fetches only public bibliographic metadata. Abstracts/full text are deliberately not copied. */
export async function searchPublicResearch(query, options = {}) {
  const term=clean(query);
  if(term.length<2) throw new Error("Enter at least two characters for research discovery.");
  const fetcher=options.fetchImpl || globalThis.fetch;
  if(typeof fetcher!=="function") throw new Error("A fetch implementation is required.");
  const rowsLimit=Math.min(25,Math.max(1,Number(options.limit)||10));
  const crossrefUrl=new URL("https://api.crossref.org/works");
  crossrefUrl.searchParams.set("query.bibliographic",term);
  crossrefUrl.searchParams.set("rows",String(rowsLimit));
  crossrefUrl.searchParams.set("select","DOI,title,author,published,published-print,published-online,container-title,URL");
  if(clean(options.mailto)) crossrefUrl.searchParams.set("mailto",clean(options.mailto));
  const europeUrl=new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search");
  europeUrl.searchParams.set("query",'TITLE_ABS:"'+term.replace(/["\\]/g," ")+'"');
  europeUrl.searchParams.set("format","json");
  europeUrl.searchParams.set("resultType","core");
  europeUrl.searchParams.set("pageSize",String(rowsLimit));
  const providers=[
    {provider:"crossref",url:crossrefUrl.toString(),normalize:normalizeCrossrefWorks},
    {provider:"europe_pmc",url:europeUrl.toString(),normalize:normalizeEuropePmcResults}
  ];
  const results=await Promise.all(providers.map(async provider=>{
    try {
      const response=await fetcher(provider.url,{headers:{"Accept":"application/json"}});
      if(!response?.ok) throw new Error("HTTP "+(response?.status||"request failed"));
      const payload=await response.json();
      return {provider:provider.provider,ok:true,results:provider.normalize(payload),error:""};
    } catch(error) {
      return {provider:provider.provider,ok:false,results:[],error:clean(error?.message)||"Provider request failed"};
    }
  }));
  return {query:term,results:results.flatMap(item=>item.results),providers:results.map(({provider,ok,error,results})=>({provider,ok,count:results.length,error})),retrievedAt:new Date().toISOString(),notice:"Discovery candidates are metadata leads, not verified technology claims. Review the original source before saving or acting."};
}

export function buildPatentSearchLinks(query) {
  const term=clean(query);
  if(!term) return [];
  const encoded=encodeURIComponent(term);
  return [
    {provider:"Google Patents",url:"https://patents.google.com/?q="+encoded,mode:"manual_search"},
    {provider:"EPO Espacenet",url:"https://worldwide.espacenet.com/patent/search?q="+encoded,mode:"manual_search"},
    {provider:"WIPO PATENTSCOPE",url:"https://patentscope.wipo.int/search/en/result.jsf?query="+encoded,mode:"manual_only_no_automated_queries"},
    {provider:"USPTO Open Data Portal",url:"https://data.uspto.gov/",mode:"portal_search_verify_current_api"}
  ];
}

export function findEarlySignalDuplicates(proposed, records = []) {
  const externalId=clean(proposed?.externalId).toLowerCase();
  const sourceUrl=clean(proposed?.sourceUrl).toLowerCase();
  return rows(records,"early_signal").filter(row=>
    (externalId && clean(row.externalId).toLowerCase()===externalId) ||
    (sourceUrl && clean(row.sourceUrl).toLowerCase()===sourceUrl)
  ).map(row=>({id:row.id,title:row.title,signalType:row.signalType,sourceName:row.sourceName}));
}

export function summarizeEarlySignalIntelligence(records = []) {
  const signals=rows(records,"early_signal");
  const patents=rows(records,"patent_record");
  const events=rows(records,"patent_event");
  const byType={};
  for(const item of signals) byType[item.signalType]=(byType[item.signalType]||0)+1;
  return {
    signalCount:signals.length,unreviewedSignals:signals.filter(row=>row.status==="unreviewed").length,
    watchedSignals:signals.filter(row=>row.status==="watch").length,confirmedSignals:signals.filter(row=>row.status==="confirmed").length,
    patentCount:patents.length,patentsWithUnknownStatus:patents.filter(row=>row.legalStatus==="unknown").length,
    patentEvents:events.length,signalsByType:Object.entries(byType).map(([signalType,count])=>({signalType,count})).sort((a,b)=>b.count-a.count),
    provenance:"Counts are derived only from records stored in AXIVESTRA. They do not imply completeness of public coverage."
  };
}
