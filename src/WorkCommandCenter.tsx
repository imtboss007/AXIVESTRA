import { useMemo, useState } from "react";
import { CalendarDays, Check, Circle, Clock3, LayoutGrid, List, Plus, Search, Trash2, Pencil, ArrowUpRight, AlertCircle } from "lucide-react";

type WorkTask = {
  id:string; title:string; date:string; time:string; type:string; property:string;
  propertyId?:string; contactId?:string; contactName?:string; notes:string; done:boolean;
  priority?:"Low"|"Normal"|"High"|"Urgent"; nextAction?:string;
};
type Props = {
  tasks:WorkTask[];
  properties:{id:string;title:string;module:string}[];
  contacts:{id:string;name:string}[];
  today:string;
  readOnly:boolean;
  onAdd:()=>void;
  onEdit:(task:WorkTask)=>void;
  onToggle:(id:string)=>void;
  onDelete:(id:string)=>void;
  onOpenModule:(name:string)=>void;
};
type Filter="All"|"Today"|"Overdue"|"Upcoming"|"Completed";
const dateText=(value:string)=>value?new Date(value+"T00:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"No due date";
const priorityClass=(value?:string)=>String(value||"Normal").toLowerCase();
export default function WorkCommandCenter({tasks,properties,contacts,today,readOnly,onAdd,onEdit,onToggle,onDelete,onOpenModule}:Props){
  const [filter,setFilter]=useState<Filter>("All");
  const [view,setView]=useState<"Board"|"List">("Board");
  const [query,setQuery]=useState("");
  const visible=useMemo(()=>{
    const q=query.trim().toLowerCase();
    return tasks.filter(task=>{
      const due=task.date||"";
      const matches=filter==="All"||(filter==="Today"&&!task.done&&due===today)||(filter==="Overdue"&&!task.done&&!!due&&due<today)||(filter==="Upcoming"&&!task.done&&due>today)||(filter==="Completed"&&task.done);
      const linked=properties.find(item=>item.id===task.propertyId);
      const contact=contacts.find(item=>item.id===task.contactId);
      const text=[task.title,task.type,task.property,linked?.title,linked?.module,task.contactName,contact?.name,task.notes,task.nextAction].filter(Boolean).join(" ").toLowerCase();
      return matches&&(!q||text.includes(q));
    }).sort((a,b)=>(a.done?1:0)-(b.done?1:0)||(a.date||"9999-99-99").localeCompare(b.date||"9999-99-99")||(a.time||"").localeCompare(b.time||""));
  },[tasks,properties,contacts,filter,query,today]);
  const counts={All:tasks.length,Today:tasks.filter(t=>!t.done&&t.date===today).length,Overdue:tasks.filter(t=>!t.done&&!!t.date&&t.date<today).length,Upcoming:tasks.filter(t=>!t.done&&t.date>today).length,Completed:tasks.filter(t=>t.done).length};
  const overdue=visible.filter(t=>!t.done&&t.date&&t.date<today).length;
  const renderTask=(task:WorkTask)=>{const property=properties.find(item=>item.id===task.propertyId);const contact=contacts.find(item=>item.id===task.contactId);const late=!task.done&&!!task.date&&task.date<today;return <article className={"ax-work-card"+(task.done?" is-done":"")} key={task.id}>
    <div className="ax-work-card-top"><span className={"ax-work-priority "+priorityClass(task.priority)}>{task.priority||"Normal"} priority</span><span className="ax-work-type">{task.type||"Task"}</span></div>
    <div className="ax-work-title-row"><button type="button" className="ax-work-check" disabled={readOnly} onClick={()=>onToggle(task.id)} aria-label={task.done?"Reopen task":"Complete task"}>{task.done?<Check size={15}/>:<Circle size={15}/>}</button><h3>{task.title}</h3></div>
    <div className={"ax-work-due"+(late?" overdue":"")}><CalendarDays size={14}/><span>{dateText(task.date)}{task.time?" · "+task.time:""}</span>{late&&<strong>Overdue</strong>}</div>
    {(property||task.property)&&<button className="ax-work-link" type="button" onClick={()=>property&&onOpenModule(property.module)}><span>{property?.module||"Linked record"}</span><strong>{property?.title||task.property}</strong><ArrowUpRight size={13}/></button>}
    {(contact||task.contactName)&&<div className="ax-work-contact">Contact · {contact?.name||task.contactName}</div>}
    {task.nextAction&&<p className="ax-work-next">{task.nextAction}</p>}
    <div className="ax-work-card-actions"><button type="button" onClick={()=>onEdit(task)} disabled={readOnly}><Pencil size={13}/> Edit</button><button type="button" onClick={()=>onToggle(task.id)} disabled={readOnly}>{task.done?"Reopen":"Complete"}</button><button type="button" className="danger" onClick={()=>onDelete(task.id)} disabled={readOnly}><Trash2 size={13}/> Delete</button></div>
  </article>};
  return <section className="ax-work-page">
    <div className="ax-work-hero"><div><span className="ax-work-eyebrow"><span/> AXIVESTRA · EXECUTION LAYER</span><h2>Work Command Center</h2><p>One live queue for tasks and commitments already stored in your AXIVESTRA workspace.</p></div><button className="primary-button" onClick={onAdd} disabled={readOnly}><Plus size={16}/> Add task</button></div>
    <div className="ax-work-metrics"><article><span>OPEN WORK</span><strong>{tasks.filter(t=>!t.done).length}</strong><small>All active tasks</small></article><article className={counts.Overdue?"attention":""}><span>OVERDUE</span><strong>{counts.Overdue}</strong><small>Needs attention</small></article><article><span>DUE TODAY</span><strong>{counts.Today}</strong><small>Scheduled for today</small></article><article><span>COMPLETED</span><strong>{counts.Completed}</strong><small>Closed tasks</small></article></div>
    <div className="ax-work-toolbar"><div className="ax-work-filters">{(["All","Today","Overdue","Upcoming","Completed"] as Filter[]).map(item=><button key={item} className={filter===item?"active":""} onClick={()=>setFilter(item)}>{item}<span>{counts[item]}</span></button>)}</div><div className="ax-work-tools"><label><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tasks, records, contacts"/></label><div className="ax-work-view"><button className={view==="Board"?"active":""} onClick={()=>setView("Board")} aria-label="Board view"><LayoutGrid size={16}/></button><button className={view==="List"?"active":""} onClick={()=>setView("List")} aria-label="List view"><List size={16}/></button></div></div></div>
    {overdue>0&&<div className="ax-work-alert"><AlertCircle size={16}/>{overdue} overdue item{overdue===1?"":"s"} in this view. Review the due date and next action.</div>}
    {visible.length===0?<div className="ax-work-empty"><Clock3 size={25}/><h3>No matching work</h3><p>{query?"Try another search term.":"Add a task or change the filter to see your work here."}</p>{!readOnly&&<button className="primary-button" onClick={onAdd}><Plus size={15}/> Create task</button>}</div>:view==="Board"?<div className="ax-work-board"><section><header><span className="ax-work-lane-dot open"/>Open <b>{visible.filter(t=>!t.done).length}</b></header><div>{visible.filter(t=>!t.done).map(renderTask)}</div></section><section><header><span className="ax-work-lane-dot done"/>Completed <b>{visible.filter(t=>t.done).length}</b></header><div>{visible.filter(t=>t.done).map(renderTask)}</div></section></div>:<div className="ax-work-list">{visible.map(renderTask)}</div>}
    <p className="ax-work-footnote">Tasks remain in AXIVESTRA’s existing local/cloud sync and backup system. Background push reminders and multi-user assignment are not enabled by this interface.</p>
  </section>;
}
