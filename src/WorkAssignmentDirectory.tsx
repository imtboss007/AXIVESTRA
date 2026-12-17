import { useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays, CheckCircle2, Clock3, Filter, ListTodo, Pencil, Plus, Search, Trash2, Users, X } from "lucide-react";
import "./work-assignment-directory.css";

export type WorkAssignmentTask = {
  id: string;
  title: string;
  date: string;
  time: string;
  type: string;
  property: string;
  propertyId?: string;
  contactId?: string;
  contactName?: string;
  notes: string;
  done: boolean;
  createdAt?: string;
  assignedAt?: string;
  assignedTo?: string;
  moduleName?: string;
  priority?: "Low" | "Normal" | "High" | "Urgent";
  nextAction?: string;
  assignmentHistory?: Array<{ assignedTo: string; assignedAt: string }>;
};

type Props = {
  tasks: WorkAssignmentTask[];
  modules: string[];
  today: string;
  onAdd: () => void;
  onEdit: (task: WorkAssignmentTask) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  readOnly?: boolean;
};

const dateOf = (task: WorkAssignmentTask) => (task.assignedAt || task.createdAt || task.date || "").slice(0, 10);
const moduleOf = (task: WorkAssignmentTask) => task.moduleName || "General";
const personOf = (task: WorkAssignmentTask) => task.assignedTo?.trim() || "Unassigned";

export default function WorkAssignmentDirectory({ tasks, modules, today, onAdd, onEdit, onToggle, onDelete, readOnly = false }: Props) {
  const [query, setQuery] = useState("");
  const [personFilter, setPersonFilter] = useState("All people");
  const [moduleFilter, setModuleFilter] = useState("All modules");
  const [dateFilter, setDateFilter] = useState<"All dates" | "Assigned today" | "Due today" | "Overdue" | "Completed">("All dates");
  const [showUnassigned, setShowUnassigned] = useState(false);

  const assignments = useMemo(() => tasks.filter(task => Boolean(task.assignedTo?.trim())), [tasks]);
  const people = useMemo(() => [...new Set(assignments.map(personOf))].sort((a,b)=>a.localeCompare(b)), [assignments]);
  const pending = assignments.filter(task => !task.done);
  const filtered = useMemo(() => assignments.filter(task => {
    const haystack = [task.title, task.assignedTo, moduleOf(task), task.type, task.property, task.contactName, task.notes, task.nextAction].filter(Boolean).join(" ").toLocaleLowerCase();
    const matchesQuery = haystack.includes(query.trim().toLocaleLowerCase());
    const matchesPerson = personFilter === "All people" || personOf(task) === personFilter;
    const matchesModule = moduleFilter === "All modules" || moduleOf(task) === moduleFilter;
    const assignedDate = dateOf(task);
    const matchesDate = dateFilter === "All dates"
      || (dateFilter === "Assigned today" && assignedDate === today)
      || (dateFilter === "Due today" && task.date === today && !task.done)
      || (dateFilter === "Overdue" && task.date < today && !task.done)
      || (dateFilter === "Completed" && task.done);
    return matchesQuery && matchesPerson && matchesModule && matchesDate;
  }).sort((a,b) => (b.assignedAt || b.createdAt || "").localeCompare(a.assignedAt || a.createdAt || "") || (a.date+"T"+a.time).localeCompare(b.date+"T"+b.time)), [assignments, query, personFilter, moduleFilter, dateFilter, today]);

  const unassigned = tasks.filter(task => !task.assignedTo?.trim() && !task.done);
  const grouped = useMemo(() => {
    const map = new Map<string, WorkAssignmentTask[]>();
    for (const task of filtered) map.set(personOf(task), [...(map.get(personOf(task)) || []), task]);
    return [...map.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
  }, [filtered]);

  return <section className="ax-work-directory">
    <div className="ax-work-directory__hero">
      <div>
        <span className="ax-work-directory__eyebrow"><span/> DAILY ACCOUNTABILITY · WORK REGISTER</span>
        <h2>Know exactly what was assigned, to whom, and what happened next.</h2>
        <p>One searchable history of work instructions across every AXIVESTRA workspace.</p>
      </div>
      <button className="primary-button" onClick={onAdd} disabled={readOnly}><Plus size={16}/> New assignment</button>
    </div>

    <div className="ax-work-directory__stats">
      <article><span>TOTAL ASSIGNMENTS</span><strong>{assignments.length.toLocaleString("en-IN")}</strong><small>Recorded work instructions</small></article>
      <article><span>PEOPLE ASSIGNED</span><strong>{people.length.toLocaleString("en-IN")}</strong><small>Distinct assignees</small></article>
      <article><span>OPEN WORK</span><strong>{pending.length.toLocaleString("en-IN")}</strong><small>Not yet completed</small></article>
      <article><span>OVERDUE</span><strong>{pending.filter(task=>task.date && task.date<today).length.toLocaleString("en-IN")}</strong><small>Past expected completion</small></article>
    </div>

    <div className="ax-work-directory__daily">
      <div><CalendarDays size={18}/><span><strong>{new Date(today+"T00:00:00").toLocaleDateString("en-IN",{weekday:"long",day:"2-digit",month:"long",year:"numeric"})}</strong><small>Daily assignment review</small></span></div>
      <div className="ax-work-directory__daily-count"><strong>{assignments.filter(task=>dateOf(task)===today).length}</strong><small>assigned today</small></div>
      <div className="ax-work-directory__daily-count"><strong>{assignments.filter(task=>task.date===today&&!task.done).length}</strong><small>due today</small></div>
    </div>

    <div className="ax-work-directory__toolbar">
      <label className="ax-work-directory__search"><Search size={16}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search person, work, module or record…"/>{query&&<button type="button" onClick={()=>setQuery("")} aria-label="Clear search"><X size={14}/></button>}</label>
      <label><span>Person</span><select value={personFilter} onChange={event=>setPersonFilter(event.target.value)}><option>All people</option>{people.map(person=><option key={person}>{person}</option>)}</select></label>
      <label><span>Module</span><select value={moduleFilter} onChange={event=>setModuleFilter(event.target.value)}><option>All modules</option>{[...new Set([...modules,...assignments.map(moduleOf)])].sort().map(module=><option key={module}>{module}</option>)}</select></label>
      <label><span>View</span><select value={dateFilter} onChange={event=>setDateFilter(event.target.value as typeof dateFilter)}>{["All dates","Assigned today","Due today","Overdue","Completed"].map(value=><option key={value}>{value}</option>)}</select></label>
    </div>

    <div className="ax-work-directory__section-head"><div><h3>Assignment register</h3><p>{filtered.length} matching assignment{filtered.length===1?"":"s"} · grouped by person</p></div><span><Users size={15}/> {grouped.length} people in view</span></div>
    {grouped.length ? <div className="ax-work-directory__groups">{grouped.map(([person,rows])=><section className="ax-work-directory__person" key={person}>
      <header><div className="ax-work-directory__avatar">{person.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]?.toUpperCase()).join("") || "?"}</div><div><h4>{person}</h4><p>{rows.length} assignment{rows.length===1?"":"s"} · {rows.filter(task=>!task.done).length} open · {rows.filter(task=>task.done).length} completed</p></div><button type="button" onClick={()=>setPersonFilter(person)} title={"Show only "+person}>View person <ArrowUpRight size={13}/></button></header>
      <div className="ax-work-directory__rows">{rows.map(task=><article key={task.id} className={task.done?"is-done":""}>
        <button className="ax-work-directory__check" onClick={()=>onToggle(task.id)} disabled={readOnly} title={task.done?"Mark open":"Mark completed"}><CheckCircle2 size={19}/></button>
        <div className="ax-work-directory__task"><strong>{task.title}</strong><div><span>{moduleOf(task)}</span><span>{task.type || "Work"}</span>{task.property&&<span>{task.property}</span>}</div>{task.notes&&<p>{task.notes}</p>}{task.assignmentHistory && task.assignmentHistory.length>1 && <p className="ax-work-directory__history">Assignment history: {task.assignmentHistory.map(item=>item.assignedTo+" · "+item.assignedAt.slice(0,10)).join(" → ")}</p>}</div>
        <div className="ax-work-directory__dates"><span>Assigned {dateOf(task)||"—"}{(task.assignedAt||task.createdAt)?.includes("T") ? " · "+new Date(task.assignedAt||task.createdAt||"").toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}) : ""}</span><strong className={task.date&&task.date<today&&!task.done?"is-overdue":""}>Due {task.date||"No date"}{task.time?" · "+task.time:""}</strong><small>{task.done?"Completed":task.priority||"Normal priority"}</small></div>
        <div className="ax-work-directory__actions"><button onClick={()=>onEdit(task)} disabled={readOnly} aria-label={"Edit "+task.title}><Pencil size={15}/></button><button onClick={()=>onDelete(task.id)} disabled={readOnly} className="delete-button" aria-label={"Delete "+task.title}><Trash2 size={15}/></button></div>
      </article>)}</div>
    </section>)}</div> : <div className="ax-work-directory__empty"><ListTodo size={26}/><strong>No assignments match this view</strong><p>Add a new assignment with a person's name, or clear the filters to see the full register.</p><button className="primary-button" onClick={onAdd} disabled={readOnly}><Plus size={15}/> New assignment</button></div>}

    <section className="ax-work-directory__unassigned">
      <button type="button" onClick={()=>setShowUnassigned(value=>!value)}><span><Filter size={15}/> Unassigned open tasks</span><strong>{unassigned.length}</strong><span>{showUnassigned?"Hide":"Review"}</span></button>
      {showUnassigned&&<div>{unassigned.length?unassigned.map(task=><article key={task.id}><span>{task.title}</span><small>{moduleOf(task)} · Due {task.date||"No date"}</small><button onClick={()=>onEdit(task)} disabled={readOnly}>Assign person <ArrowUpRight size={13}/></button></article>):<p>All open tasks have a person assigned.</p>}</div>}
    </section>
    <p className="ax-work-directory__footnote"><Clock3 size={13}/> Assignment history uses the original creation timestamp. Editing a task preserves its original assignment date.</p>
  </section>;
}
