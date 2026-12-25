import { useState } from "react";
import type { FollowUpEntry, FollowUpPriority, FollowUpStatus } from "./lib/follow-ups";
import { normalizeIndianAmount, formatIndianCompactAmount } from "./lib/indian-amount.mjs";

type Property = { id:string; title:string; module:string; value:string; status?:string };
type Contact = { id:string; name:string; phone?:string; role?:string };
export type FollowUpDraft = { propertyId:string; entry:FollowUpEntry };
type Props = {
  properties:Property[];
  contacts:Contact[];
  defaultPropertyId?:string;
  defaultContactId?:string;
  initial?:FollowUpEntry|null;
  initialDescription?:string;
  initialNotes?:string;
  initialDate?:string;
  onSave:(draft:FollowUpDraft)=>void;
  onCancel:()=>void;
};

const localDateInputValue = () => { const date=new Date(); return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-"); };

export default function FollowUpForm({properties,contacts,defaultPropertyId,defaultContactId,initial,initialDescription,initialNotes,initialDate,onSave,onCancel}:Props) {
  const [amountError,setAmountError]=useState("");
  const [form,setForm]=useState(()=>{
    const property=properties.find(item=>item.id===defaultPropertyId);
    return {
      propertyId:defaultPropertyId||"",
      contactIds:initial?.contactIds ?? (defaultContactId ? [defaultContactId] : []),
      description:initial?.description ?? initialDescription ?? (property ? "Follow up · "+property.title : ""),
      amount:initial?.amount ? (formatIndianCompactAmount(initial.amount) || initial.amount) : (property?.value ? formatIndianCompactAmount(property.value) : ""),
      date:initial?.date ?? initialDate ?? localDateInputValue(),
      time:initial?.time ?? "10:00",
      priority:initial?.priority ?? "Normal" as FollowUpPriority,
      status:initial?.status ?? "Open" as FollowUpStatus,
      notes:initial?.notes ?? initialNotes ?? "",
      nextAction:initial?.nextAction ?? ""
    };
  });
  const update=(key:string,value:string)=>setForm(previous=>({...previous,[key]:value}));
  const selectedProperty=properties.find(item=>item.id===form.propertyId);
  const toggleContact=(id:string)=>{
    setForm(previous=>({...previous,contactIds:previous.contactIds.includes(id)
      ? previous.contactIds.filter(value=>value!==id)
      : [...previous.contactIds,id]}));
  };
  return <form className="form-card ax-followup-form" onSubmit={event=>{
    event.preventDefault();
    if(!form.propertyId || !form.description.trim() || !form.date) return;
    const normalizedAmount=normalizeIndianAmount(form.amount);
    if(form.amount.trim() && normalizedAmount===null){setAmountError("Enter a valid INR amount, such as 4 Cr or 25 Lakhs.");return;}
    setAmountError("");
    onSave({
      propertyId:form.propertyId,
      entry:{
        id:initial?.id || (typeof crypto!=="undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "fu-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8)),
        contactIds:form.contactIds,
        description:form.description.trim(),
        amount:form.amount.trim()?String(normalizedAmount):"",
        date:form.date,
        time:form.time,
        priority:form.priority,
        status:form.status,
        notes:form.notes.trim(),
        nextAction:form.nextAction.trim(),
        assignedAt:initial?.assignedAt || new Date().toISOString()
      }
    });
  }}>
    <label>Related module record *<select required value={form.propertyId} onChange={event=>{
      const id=event.target.value;
      const item=properties.find(property=>property.id===id);
      setForm(previous=>({...previous,propertyId:id,amount:previous.amount || (item?.value ? (formatIndianCompactAmount(item.value) || item.value) : "")}));
    }}><option value="">Choose source record</option>{properties.map(item=><option key={item.id} value={item.id}>{item.module} · {item.title}</option>)}</select></label>
    {selectedProperty && <div className="ax-followup-source-context"><strong>{selectedProperty.module}</strong><span>{selectedProperty.title}</span><small>Record value / amount: {formatIndianCompactAmount(selectedProperty.value)}</small></div>}
    <label>Follow-up description *<input required value={form.description} onChange={event=>update("description",event.target.value)} placeholder="What specifically must be followed up?"/></label>
    <div className="form-two"><label>Follow-up date *<input required type="date" value={form.date} onChange={event=>update("date",event.target.value)}/></label><label>Follow-up time<input type="time" value={form.time} onChange={event=>update("time",event.target.value)}/></label></div>
    <div className="ax-followup-quick-dates" aria-label="Quick reminder dates">
      <span>Remind me</span>
      {([{label:"Today",days:0},{label:"Tomorrow",days:1},{label:"3 days",days:3},{label:"1 week",days:7}] as const).map(option=><button type="button" key={option.label} onClick={()=>{const date=new Date();date.setHours(12,0,0,0);date.setDate(date.getDate()+option.days);update("date",[date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-"));}}>{option.label}</button>)}
    </div>
    <div className="form-two"><label>Priority<select value={form.priority} onChange={event=>update("priority",event.target.value)}>{(["Urgent","High","Normal","Low"] as FollowUpPriority[]).map(value=><option key={value}>{value}</option>)}</select></label><label>Status<select value={form.status} onChange={event=>update("status",event.target.value)}>{(["Open","In Progress","Completed","Cancelled"] as FollowUpStatus[]).map(value=><option key={value}>{value}</option>)}</select></label></div>
    <label>Follow-up amount (₹)<input inputMode="decimal" value={form.amount} onChange={event=>{update("amount",event.target.value);setAmountError("");}} placeholder="e.g. 4 Cr or 25 Lakhs (optional)"/></label>{amountError&&<p className="ax-inr-amount-error" role="alert">{amountError}</p>}
    <fieldset className="ax-followup-contact-picker"><legend>Follow-up people</legend><p>Select one or more people responsible for this follow-up.</p><div className="ax-followup-contact-options">{contacts.length ? contacts.map(person=><label key={person.id} className={form.contactIds.includes(person.id)?"selected":""}><input type="checkbox" checked={form.contactIds.includes(person.id)} onChange={()=>toggleContact(person.id)}/><span><strong>{person.name}</strong><small>{person.role || person.phone || "Contact"}</small></span></label>) : <small>No contacts saved yet. Add contacts first.</small>}</div></fieldset>
    <label>Next action<input value={form.nextAction} onChange={event=>update("nextAction",event.target.value)} placeholder="Specific next step after this contact"/></label>
    <label>Notes<textarea rows={3} value={form.notes} onChange={event=>update("notes",event.target.value)} placeholder="Call notes, pending documents, commitments and context"/></label>
    <div className="form-actions"><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button type="submit" className="primary-button">{initial?"Save follow-up changes":"Save follow-up"}</button></div>
  </form>;
}
