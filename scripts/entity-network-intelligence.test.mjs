import assert from "node:assert/strict";
import {
 ENTITY_NETWORK_RELATIONSHIP_TYPES,validateEntityNetworkRelationship,isEntityNetworkRelationshipActive,
 summarizeEntityNetwork,findEntityNetworkPath,findOwnershipControlCycles,findDuplicateEntityNetworkRelationships
} from "../src/lib/entity-network-intelligence.mjs";
const nodes=[
 {id:"a",kind:"entity",entityType:"company",name:"Alpha Holdings"},
 {id:"b",kind:"entity",entityType:"company",name:"Beta Manufacturing"},
 {id:"c",kind:"entity",entityType:"fund",name:"Capital Fund"},
 {id:"d",kind:"entity",entityType:"person",name:"Director One"},
 {id:"e",kind:"entity",entityType:"company",name:"Isolated Entity"}
];
const edge=(id,from,to,type,extra={})=>({id,kind:"relationship",fromEntityId:from,toEntityId:to,relationshipType:type,verificationStatus:"verified",sourceName:"Official registry",sourceUrl:"https://registry.example.test/record/"+id,evidenceRef:"registry:"+id,effectiveFrom:"2025-01-01",...extra});
const edges=[
 edge("ab","a","b","owns"),
 edge("bc","b","c","invests_in"),
 edge("cd","c","d","board_member_of"),
 edge("unv","d","a","advisor_to",{verificationStatus:"unverified"}),
 edge("dis","e","a","related_to",{verificationStatus:"disputed"}),
 edge("old","a","e","related_to",{effectiveTo:"2025-01-01"})
];
const records=[...nodes,...edges];
const proposed={id:"new",kind:"relationship",fromEntityId:"a",toEntityId:"b",relationshipType:"owns",verificationStatus:"unverified",sourceName:"Registry",sourceUrl:"https://example.org",evidenceRef:"record:1",effectiveFrom:"2026-01-01",effectiveTo:"2026-12-01"};
assert.deepEqual(validateEntityNetworkRelationship(proposed,records),[]);
assert.ok(ENTITY_NETWORK_RELATIONSHIP_TYPES.includes("beneficial_owner_of"));
assert.ok(validateEntityNetworkRelationship({...proposed,toEntityId:"missing"},records).some(x=>x.includes("existing entity ID")));
assert.ok(validateEntityNetworkRelationship({...proposed,toEntityId:"a"},records).some(x=>x.includes("itself")));
assert.ok(validateEntityNetworkRelationship({...proposed,sourceUrl:"http://bad.test"},records).some(x=>x.includes("HTTPS")));
assert.ok(validateEntityNetworkRelationship({...proposed,effectiveFrom:"2026-10-01",effectiveTo:"2026-09-30"},records).some(x=>x.includes("earlier")));
assert.ok(validateEntityNetworkRelationship({...proposed,evidenceRef:""},records).some(x=>x.includes("Evidence locator")));
assert.equal(isEntityNetworkRelationshipActive(edges[0],"2026-12-07"),true);
assert.equal(isEntityNetworkRelationshipActive(edges[5],"2026-12-07"),false);
const summary=summarizeEntityNetwork(records,{asOf:"2026-12-07"});
assert.equal(summary.nodeCount,5);
assert.equal(summary.relationshipCount,6);
assert.equal(summary.verified,4);
assert.equal(summary.unverified,1);
assert.equal(summary.disputed,1);
assert.equal(summary.active,5);
assert.equal(summary.inactive,1);
assert.equal(summary.missingEvidence,0);
assert.equal(summary.unresolved,0);
assert.equal(summary.isolatedEntities,1);
assert.equal(summary.connectedComponents,2);
assert.equal(summary.mostConnected[0].id,"b");
const verifiedPath=findEntityNetworkPath(records,"a","d",{asOf:"2026-12-07"});
assert.equal(verifiedPath.hops,3);
assert.deepEqual(verifiedPath.nodes.map(x=>x.id),["a","b","c","d"]);
assert.equal(findEntityNetworkPath(records,"a","d",{asOf:"2026-12-07",direction:"either"}).hops,3);
assert.equal(findEntityNetworkPath(records,"d","a",{asOf:"2026-12-07"}),null);
assert.equal(findEntityNetworkPath(records,"d","a",{asOf:"2026-12-07",includeUnverified:true}).hops,1);
assert.equal(findEntityNetworkPath(records,"a","e",{asOf:"2026-12-07"}),null,"disputed and expired edges are not used as verified paths");
const missingProof=[...records,edge("no-proof","e","a","related_to",{sourceName:"",evidenceRef:""})];
assert.equal(findEntityNetworkPath(missingProof,"e","a",{asOf:"2026-12-07"}),null,"verified records with missing provenance are not used as graph paths");
const duplicate=findDuplicateEntityNetworkRelationships({...proposed,effectiveFrom:"2025-01-01"},records);
assert.equal(duplicate.length,1);
const cycleRecords=[
 ...nodes.slice(0,3),
 edge("own1","a","b","owns"),
 edge("parent","b","c","parent_of"),
 edge("sub","a","c","subsidiary_of")
];
const cycles=findOwnershipControlCycles(cycleRecords,{asOf:"2026-12-07"});
assert.equal(cycles.length,1);
assert.deepEqual(cycles[0].map(x=>x.id),["a","b","c","a"]);
assert.equal(findOwnershipControlCycles([...cycleRecords,edge("pending","c","a","controls",{verificationStatus:"unverified"})],{asOf:"2026-12-07"}).length,1,"unverified edges cannot create ownership/control cycle findings");
assert.equal(findOwnershipControlCycles([...cycleRecords,edge("missing-proof","c","a","controls",{sourceName:"",evidenceRef:""})],{asOf:"2026-12-07"}).length,1,"verified ownership links without provenance cannot create cycle findings");
assert.throws(()=>summarizeEntityNetwork(records,{asOf:"bad-date"}),/valid as-of date/);
console.log("Entity network intelligence tests passed.");
