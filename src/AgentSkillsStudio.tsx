import { useMemo, useState } from "react";
import { ArrowUpRight, Check, Clipboard, Copy, ExternalLink, Search, Sparkles } from "lucide-react";
import { agentSkillCategories, agentSkills, agentSkillWorkflows, filterAgentSkills } from "./lib/agent-skills.mjs";

export default function AgentSkillsStudio() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [feedback, setFeedback] = useState("");

  const visibleSkills = useMemo(
    () => filterAgentSkills({ query, category }),
    [query, category]
  );

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback(label + " copied.");
    } catch {
      setFeedback("Clipboard access is unavailable here. Open the source and copy the instruction manually.");
    }
  };

  return <section className="ax-agent-skills" aria-labelledby="ax-agent-skills-title">
    <header className="ax-agent-skills__hero">
      <div className="ax-agent-skills__hero-copy">
        <span className="section-kicker">CAPABILITY RESEARCH · AGENT SKILLS</span>
        <h1 id="ax-agent-skills-title">Agent Skills Studio</h1>
        <p>Fifteen source-linked skills from the references, reviewed for licence, runtime and product fit. Use the useful methods in AXIVESTRA; keep unrelated toolchains optional.</p>
        <div className="ax-agent-skills__hero-meta">
          <span><strong>{agentSkills.length}</strong> reviewed repositories</span>
          <span><strong>{agentSkillWorkflows.length}</strong> ready-to-copy workflows</span>
          <span>Open-source-first · no new runtime dependency</span>
        </div>
      </div>
      <div className="ax-agent-skills__hero-mark" aria-hidden="true"><Sparkles size={28}/><span>CURATED<br/>NOT BULK-LOADED</span></div>
    </header>

    <section className="ax-agent-skills__workflows" aria-labelledby="ax-agent-workflows-title">
      <div className="ax-agent-skills__section-head">
        <div><span className="section-kicker">READY TO USE</span><h2 id="ax-agent-workflows-title">AXIVESTRA workflows</h2><p>Copy a complete task brief that combines relevant skills with AXIVESTRA's data and safety boundaries.</p></div>
        <span className="ax-agent-skills__section-count">{agentSkillWorkflows.length} workflows</span>
      </div>
      <div className="ax-agent-skills__workflow-grid">
        {agentSkillWorkflows.map(workflow => <article className="ax-agent-skills__workflow" key={workflow.id} data-testid={"agent-skill-workflow-" + workflow.id}>
          <div className="ax-agent-skills__workflow-top"><span className="ax-agent-skills__workflow-index">{String(agentSkillWorkflows.indexOf(workflow) + 1).padStart(2,"0")}</span><span>{workflow.skills.length} skills</span></div>
          <h3>{workflow.title}</h3>
          <p>{workflow.summary}</p>
          <div className="ax-agent-skills__skill-tags">{workflow.skills.map(id => <span key={id}>{agentSkills.find(skill=>skill.id===id)?.name || id}</span>)}</div>
          <button type="button" className="ax-agent-skills__action" onClick={()=>void copyText(workflow.prompt, workflow.title + " brief")}><Copy size={14}/> Copy workflow brief</button>
        </article>)}
      </div>
    </section>

    <section className="ax-agent-skills__catalog" aria-labelledby="ax-agent-catalog-title">
      <div className="ax-agent-skills__section-head">
        <div><span className="section-kicker">SOURCE REGISTER</span><h2 id="ax-agent-catalog-title">Skill catalogue</h2><p>Filter by purpose. Open the original repository before installing or reusing any code.</p></div>
        <span className="ax-agent-skills__section-count" aria-live="polite">{visibleSkills.length} of {agentSkills.length}</span>
      </div>
      <div className="ax-agent-skills__toolbar">
        <label className="ax-agent-skills__search"><Search size={16}/><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search skills, owners or capabilities…" aria-label="Search agent skills"/>{query&&<button type="button" aria-label="Clear agent skill search" onClick={()=>setQuery("")}>×</button>}</label>
        <div className="ax-agent-skills__filters" role="group" aria-label="Filter agent skills by category">
          {agentSkillCategories.map(item=><button key={item} type="button" className={category===item?"active":""} aria-pressed={category===item} onClick={()=>setCategory(item)}>{item}</button>)}
        </div>
      </div>

      <div className="ax-agent-skills__grid">
        {visibleSkills.map(skill=><article className="ax-agent-skills__card" key={skill.id} data-testid={"agent-skill-card-" + skill.id}>
          <div className="ax-agent-skills__card-top">
            <span className="ax-agent-skills__category">{skill.category}</span>
            <span className={"ax-agent-skills__fit " + (skill.adoption==="Research only"?"is-research":skill.adoption==="Optional separate toolchain"||skill.adoption==="Optional toolchain"||skill.adoption==="Optional marketing-site inspiration"||skill.adoption==="Optional website audit"||skill.adoption==="Optional marketing workflow"?"is-optional":"is-adopt")}>{skill.adoption}</span>
          </div>
          <h3>{skill.name}</h3>
          <a className="ax-agent-skills__repo" href={skill.sourceUrl} target="_blank" rel="noreferrer">{skill.repo}<ExternalLink size={12}/></a>
          <p className="ax-agent-skills__summary">{skill.summary}</p>
          <div className="ax-agent-skills__fit-note"><strong>AXIVESTRA fit</strong><span>{skill.axivestraUse}</span></div>
          <div className="ax-agent-skills__guardrail"><strong>Adoption check</strong><span>{skill.guardrail}</span></div>
          <div className="ax-agent-skills__license"><span>Licence</span><strong>{skill.license}</strong><small>{skill.licenseNote}</small></div>
          <div className="ax-agent-skills__card-actions">
            <button type="button" className="ax-agent-skills__action" onClick={()=>void copyText(skill.installCommand,skill.name + " install instruction")}><Clipboard size={14}/> Copy install</button>
            <button type="button" className="ax-agent-skills__action is-quiet" onClick={()=>void copyText(skill.prompt,skill.name + " AXIVESTRA brief")}><Copy size={14}/> Copy task brief</button>
            <a className="ax-agent-skills__source" href={skill.sourceUrl} target="_blank" rel="noreferrer">Source <ArrowUpRight size={13}/></a>
          </div>
        </article>)}
      </div>
      {visibleSkills.length===0 && <div className="ax-agent-skills__empty"><Search size={22}/><strong>No matching skill</strong><span>Try another term or select All.</span><button type="button" className="secondary-button" onClick={()=>{setQuery("");setCategory("All");}}>Clear filters</button></div>}
      <p className="ax-agent-skills__feedback" role="status" aria-live="polite">{feedback || "Copy actions prepare instructions only. They do not install software, connect accounts or execute third-party skills inside AXIVESTRA."}</p>
    </section>

    <aside className="ax-agent-skills__boundary">
      <div><span className="section-kicker">IMPORTANT BOUNDARY</span><strong>Catalogued does not mean installed or connected.</strong><p>These are agent skills and plugin repositories, not drop-in AXIVESTRA runtime libraries. The catalogue does not download or execute them. Paid services, provider credentials, account permissions and bundled asset licences must be checked separately.</p></div>
      <span className="ax-agent-skills__audit-date">Repository review: 03 Jan 2027</span>
    </aside>
  </section>;
}
