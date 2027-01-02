export type AgentSkillCategory = "Design & UI" | "Research & Growth" | "Writing & Documents" | "Visual & Video" | "Creative Engineering";
export type AgentSkill = {
  id: string; name: string; repo: string; category: AgentSkillCategory; summary: string;
  license: string; licenseNote: string; adoption: string; axivestraUse: string;
  guardrail: string; installCommand: string; prompt: string; sourceUrl: string;
};
export type AgentSkillWorkflow = { id:string; title:string; skills:string[]; summary:string; prompt:string };
export const agentSkillCategories: string[];
export const agentSkills: AgentSkill[];
export const agentSkillWorkflows: AgentSkillWorkflow[];
export function findAgentSkill(id:string):AgentSkill|null;
export function filterAgentSkills(options?:{query?:string;category?:string}):AgentSkill[];
