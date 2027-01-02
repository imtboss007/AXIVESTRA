import assert from "node:assert/strict";
import { agentSkillCategories, agentSkills, agentSkillWorkflows, filterAgentSkills, findAgentSkill } from "../src/lib/agent-skills.mjs";

assert.equal(agentSkills.length, 15, "all fifteen skills shown in the two references must be catalogued");
assert.equal(new Set(agentSkills.map(item => item.id)).size, agentSkills.length, "skill IDs must be unique");
assert.equal(new Set(agentSkills.map(item => item.repo)).size, agentSkills.length, "each skill must map to one repository");
for (const skill of agentSkills) {
  assert.ok(skill.name && skill.repo && skill.summary && skill.sourceUrl.startsWith("https://github.com/"), skill.id);
  assert.ok(skill.prompt.length > 80, "each skill needs an AXIVESTRA-ready task brief: " + skill.id);
  assert.ok(skill.guardrail.length > 20, "each skill needs an explicit adoption guardrail: " + skill.id);
  assert.ok(skill.license, "each skill needs a licence status: " + skill.id);
  assert.ok(agentSkillCategories.includes(skill.category), "category must be filterable: " + skill.id);
}
assert.equal(findAgentSkill("sprite-stacking")?.license, "Not verified");
assert.equal(findAgentSkill("scrolltide")?.license, "Mixed: MIT skill; restricted example builds/assets");
assert.equal(filterAgentSkills({ category: "Visual & Video" }).length, 4);
assert.equal(filterAgentSkills({ query: "impeccable" }).length, 1);
assert.equal(filterAgentSkills({ query: "not-a-skill" }).length, 0);
assert.equal(agentSkillWorkflows.length, 5);
for (const workflow of agentSkillWorkflows) {
  assert.ok(workflow.skills.length >= 2);
  assert.ok(workflow.skills.every(id => findAgentSkill(id)), "workflow references a known skill: " + workflow.id);
  assert.ok(workflow.prompt.length > 100);
}
console.log("Agent skill catalogue tests passed (15 skills, 5 workflows, licence and adoption guardrails).");
