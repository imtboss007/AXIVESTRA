import { CAPITAL_RELATIONSHIP_TYPES } from "./capital-intelligence.mjs";

export const ENTITY_NETWORK_RELATIONSHIP_TYPES = Object.freeze([...new Set([
  ...CAPITAL_RELATIONSHIP_TYPES,
  "beneficial_owner_of","board_member_of","director_of","officer_of","controls","controlled_by",
  "holds_shares_in","funded_by","borrower_of","lender_to","guarantor_for","collateral_for",
  "tenant_of","landlord_of","buyer_from","seller_to","counsel_for","legal_representative_of",
  "trustee_of","administrator_of","custodian_of","operates","employs","employed_by",
  "partner_of","joint_venture_with","service_provider_to","customer_of","supplier_to"
])]);

export const ENTITY_NETWORK_STATUSES = Object.freeze(["unverified","verified","disputed","rejected"]);
const clean = value => String(value ?? "").trim();
const rows = (records, kind) => records.filter(row => row?.kind === kind);
const validDate = value => {
  const text = clean(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === text;
};
const nodeName = node => clean(node?.name || node?.legalName || node?.id || "Unnamed entity");

export function validateEntityNetworkRelationship(input, records = []) {
  const issues = [];
  const entities = rows(records, "entity");
  const fromId = clean(input?.fromEntityId);
  const toId = clean(input?.toEntityId);
  if (!entities.some(row => row.id === fromId)) issues.push("From entity must reference an existing entity ID.");
  if (!entities.some(row => row.id === toId)) issues.push("To entity must reference an existing entity ID.");
  if (fromId && toId && fromId === toId) issues.push("An entity cannot be linked to itself.");
  if (!ENTITY_NETWORK_RELATIONSHIP_TYPES.includes(clean(input?.relationshipType))) issues.push("Choose a supported relationship type.");
  if (!ENTITY_NETWORK_STATUSES.includes(clean(input?.verificationStatus))) issues.push("Choose a supported verification state.");
  if (!clean(input?.sourceName) || clean(input.sourceName).length > 160) issues.push("Source name is required and limited to 160 characters.");
  if (!clean(input?.evidenceRef) || clean(input.evidenceRef).length > 500) issues.push("Evidence locator is required and limited to 500 characters.");
  if (clean(input?.sourceUrl) && !/^https:\/\//i.test(clean(input.sourceUrl))) issues.push("Source URL must use HTTPS.");
  for (const field of ["effectiveFrom","effectiveTo"]) {
    if (clean(input?.[field]) && !validDate(input[field])) issues.push(field + " must be a valid calendar date.");
  }
  if (clean(input?.effectiveFrom) && clean(input?.effectiveTo) && input.effectiveTo < input.effectiveFrom) {
    issues.push("Effective end date cannot be earlier than effective start date.");
  }
  if (clean(input?.notes).length > 3000) issues.push("Relationship notes are limited to 3,000 characters.");
  return [...new Set(issues)];
}

export function isEntityNetworkRelationshipActive(edge, asOf) {
  const date = clean(asOf);
  if (!validDate(date)) throw new Error("A valid as-of date is required.");
  const from = clean(edge?.effectiveFrom);
  const to = clean(edge?.effectiveTo);
  if (from && !validDate(from)) return false;
  if (to && !validDate(to)) return false;
  if (from && from > date) return false;
  if (to && to < date) return false;
  return true;
}

function hasRelationshipEvidence(edge) {
  return Boolean(clean(edge?.sourceName) && clean(edge?.evidenceRef) && (!clean(edge?.sourceUrl) || clean(edge.sourceUrl).toLowerCase().startsWith("https://")));
}

function relationshipStatus(edge) {
  return ENTITY_NETWORK_STATUSES.includes(clean(edge?.verificationStatus))
    ? clean(edge.verificationStatus) : "unverified";
}

function canonicalOwnershipArc(edge) {
  const from = clean(edge?.fromEntityId);
  const to = clean(edge?.toEntityId);
  const type = clean(edge?.relationshipType);
  if (["owns","beneficial_owner_of","parent_of","controls","holds_shares_in"].includes(type)) return [from,to];
  if (["subsidiary_of","controlled_by"].includes(type)) return [to,from];
  return null;
}

export function findOwnershipControlCycles(records = [], options = {}) {
  const asOf = clean(options.asOf) || new Date().toISOString().slice(0,10);
  if (!validDate(asOf)) throw new Error("A valid as-of date is required.");
  const entities = rows(records,"entity");
  const ids = new Set(entities.map(row => clean(row.id)).filter(Boolean));
  const adjacency = new Map([...ids].map(id => [id, []]));
  for (const edge of rows(records,"relationship")) {
    if (relationshipStatus(edge) !== "verified" || !hasRelationshipEvidence(edge) || !isEntityNetworkRelationshipActive(edge,asOf)) continue;
    const arc = canonicalOwnershipArc(edge);
    if (!arc || !ids.has(arc[0]) || !ids.has(arc[1])) continue;
    adjacency.get(arc[0]).push(arc[1]);
  }
  for (const list of adjacency.values()) list.sort();
  const cycles = new Map();
  for (const start of [...ids].sort()) {
    const visit = (current,path,seen) => {
      for (const next of adjacency.get(current) || []) {
        if (next === start && path.length > 1) {
          const body = path.slice();
          const rotations = body.map((_,i)=>body.slice(i).concat(body.slice(0,i)).join("|"));
          const key = rotations.sort()[0];
          const normalized = key.split("|");
          cycles.set(key,normalized.concat(normalized[0]));
        } else if (!seen.has(next) && path.length < ids.size) {
          const nextSeen = new Set(seen); nextSeen.add(next);
          visit(next,path.concat(next),nextSeen);
        }
      }
    };
    visit(start,[start],new Set([start]));
  }
  return [...cycles.values()].map(path=>path.map(id=>({id,name:nodeName(entities.find(row=>row.id===id))})));
}

export function summarizeEntityNetwork(records = [], options = {}) {
  const asOf = clean(options.asOf) || new Date().toISOString().slice(0,10);
  if (!validDate(asOf)) throw new Error("A valid as-of date is required.");
  const entities = rows(records,"entity").filter(row=>clean(row.id));
  const byId = new Map(entities.map(row=>[clean(row.id),row]));
  const edges = rows(records,"relationship");
  const stats = {verified:0,unverified:0,disputed:0,rejected:0,active:0,inactive:0,missingEvidence:0,unresolved:0};
  const degree = new Map(entities.map(row=>[clean(row.id),{id:clean(row.id),name:nodeName(row),degree:0,inDegree:0,outDegree:0}]));
  const typeCounts = new Map();
  const adjacency = new Map(entities.map(row=>[clean(row.id),new Set()]));
  for (const edge of edges) {
    const status = relationshipStatus(edge);
    stats[status]++;
    if (!clean(edge.sourceName) || !clean(edge.evidenceRef)) stats.missingEvidence++;
    const from = clean(edge.fromEntityId), to = clean(edge.toEntityId);
    if (!byId.has(from) || !byId.has(to)) { stats.unresolved++; continue; }
    const type = clean(edge.relationshipType) || "unknown";
    typeCounts.set(type,(typeCounts.get(type)||0)+1);
    const active = isEntityNetworkRelationshipActive(edge,asOf);
    if (active) stats.active++; else stats.inactive++;
    if (!active || status !== "verified" || !hasRelationshipEvidence(edge)) continue;
    const a=degree.get(from),b=degree.get(to);
    a.outDegree++; b.inDegree++;
    a.degree++; b.degree++;
    adjacency.get(from).add(to); adjacency.get(to).add(from);
  }
  const visited = new Set();
  let components = 0;
  for (const id of [...byId.keys()].sort()) {
    if (visited.has(id)) continue;
    components++;
    const stack=[id]; visited.add(id);
    while(stack.length) {
      const current=stack.pop();
      for(const next of adjacency.get(current)||[]) if(!visited.has(next)){visited.add(next);stack.push(next);}
    }
  }
  const entitiesByDegree=[...degree.values()].sort((a,b)=>b.degree-a.degree||a.name.localeCompare(b.name));
  return {
    asOf,nodeCount:entities.length,relationshipCount:edges.length,
    ...stats,isolatedEntities:entitiesByDegree.filter(row=>row.degree===0).length,
    connectedComponents:components,
    relationshipTypes:[...typeCounts.entries()].map(([type,count])=>({type,count})).sort((a,b)=>b.count-a.count||a.type.localeCompare(b.type)),
    mostConnected:entitiesByDegree.filter(row=>row.degree>0).slice(0,10),
    cycles:findOwnershipControlCycles(records,{asOf}),
    provenance:"Graph metrics use only explicitly stored entity IDs and relationship records. They do not establish legal or beneficial ownership."
  };
}

export function findEntityNetworkPath(records = [], fromEntityId, toEntityId, options = {}) {
  const from=clean(fromEntityId),to=clean(toEntityId);
  if (!from || !to) throw new Error("Select both start and destination entities.");
  const asOf=clean(options.asOf)||new Date().toISOString().slice(0,10);
  if (!validDate(asOf)) throw new Error("A valid as-of date is required.");
  const entities=rows(records,"entity");
  const byId=new Map(entities.map(row=>[clean(row.id),row]));
  if (!byId.has(from)||!byId.has(to)) return null;
  if (from===to) return {nodes:[{id:from,name:nodeName(byId.get(from))}],edges:[],hops:0,asOf};
  const adjacency=new Map(entities.map(row=>[clean(row.id),[]]));
  const allowed=new Set(options.includeUnverified?["verified","unverified"]:["verified"]);
  for(const edge of rows(records,"relationship")) {
    if(!allowed.has(relationshipStatus(edge))||!hasRelationshipEvidence(edge)||!isEntityNetworkRelationshipActive(edge,asOf)) continue;
    const a=clean(edge.fromEntityId),b=clean(edge.toEntityId);
    if(!byId.has(a)||!byId.has(b)) continue;
    const step={edge,from:a,to:b};
    adjacency.get(a).push(step);
    if(options.direction==="either") adjacency.get(b).push({edge,from:b,to:a});
  }
  for(const list of adjacency.values()) list.sort((a,b)=>clean(a.edge.relationshipType).localeCompare(clean(b.edge.relationshipType))||a.to.localeCompare(b.to)||clean(a.edge.id).localeCompare(clean(b.edge.id)));
  const queue=[from],seen=new Set([from]),parent=new Map();
  const maxDepth=Math.max(1,Math.min(30,Number(options.maxDepth)||12));
  while(queue.length) {
    const current=queue.shift();
    const previous=parent.get(current);
    const depth=previous?previous.depth:0;
    if(depth>=maxDepth) continue;
    for(const step of adjacency.get(current)||[]) {
      if(seen.has(step.to)) continue;
      seen.add(step.to); parent.set(step.to,{from:current,step,depth:depth+1});
      if(step.to===to) {
        const steps=[];let cursor=to;
        while(cursor!==from){const item=parent.get(cursor);steps.push(item.step);cursor=item.from;}
        steps.reverse();
        const ids=[from,...steps.map(item=>item.to)];
        return {nodes:ids.map(id=>({id,name:nodeName(byId.get(id))})),edges:steps.map(item=>({
          id:item.edge.id,relationshipType:item.edge.relationshipType,
          verificationStatus:relationshipStatus(item.edge),sourceName:item.edge.sourceName||"",
          sourceUrl:item.edge.sourceUrl||"",evidenceRef:item.edge.evidenceRef||""
        })),hops:steps.length,asOf};
      }
      queue.push(step.to);
    }
  }
  return null;
}

export function findDuplicateEntityNetworkRelationships(proposed, records = []) {
  const from=clean(proposed?.fromEntityId),to=clean(proposed?.toEntityId),type=clean(proposed?.relationshipType);
  if(!from||!to||!type)return [];
  return rows(records,"relationship").filter(edge =>
    edge.id!==proposed?.id && clean(edge.fromEntityId)===from && clean(edge.toEntityId)===to &&
    clean(edge.relationshipType)===type && clean(edge.effectiveFrom)===clean(proposed?.effectiveFrom)
  ).map(edge=>({id:edge.id,verificationStatus:relationshipStatus(edge),sourceName:clean(edge.sourceName),evidenceRef:clean(edge.evidenceRef)}));
}
