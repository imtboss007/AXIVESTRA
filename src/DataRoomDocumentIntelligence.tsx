import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { BadgeCheck, FileText, LockKeyhole, Plus, ShieldAlert } from "lucide-react";
import {
  DATA_ROOM_DOCUMENT_CATEGORIES, DATA_ROOM_DOCUMENT_STATUSES, DATA_ROOM_PRIORITIES,
  DATA_ROOM_REQUEST_STATUSES, DATA_ROOM_SENSITIVITY, assessDataRoomReadiness,
  nextDataRoomVersion, summarizeDataRoom, validateDataRoomDocument, validateDataRoomRequest
} from "./lib/data-room.mjs";

type RecordItem = Record<string, unknown> & { id: string; kind: string };
type Props = { records: RecordItem[]; onChange: (records: RecordItem[]) => void; entities: RecordItem[]; companyRole?: string };
type DocumentForm = {
  title: string; category: string; sensitivity: string; versionLabel: string;
  documentDate: string; expiryDate: string; owner: string; evidenceRef: string; notes: string;
};
type RequestForm = {
  title: string; category: string; priority: string; requestedAt: string; dueDate: string;
  owner: string; notes: string;
};
const clean = (value: unknown) => String(value ?? "").trim();
const today = () => new Date().toISOString().slice(0, 10);
const makeId = () => globalThis.crypto?.randomUUID?.() || "data-room-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const label = (value: unknown) => clean(value).split("_").map(part => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ");
const emptyDocument = (): DocumentForm => ({
  title: "", category: "corporate", sensitivity: "confidential", versionLabel: "1.0",
  documentDate: "", expiryDate: "", owner: "", evidenceRef: "", notes: ""
});
const emptyRequest = (): RequestForm => ({
  title: "", category: "corporate", priority: "normal", requestedAt: today(),
  dueDate: "", owner: "", notes: ""
});

export default function DataRoomDocumentIntelligence({ records, onChange, entities, companyRole }: Props) {
  const [section, setSection] = useState<"documents" | "requests">("documents");
  const [companyId, setCompanyId] = useState("");
  const [documentForm, setDocumentForm] = useState<DocumentForm>(emptyDocument);
  const [requestForm, setRequestForm] = useState<RequestForm>(emptyRequest);
  const [notice, setNotice] = useState("");
  const [requestLinks, setRequestLinks] = useState<Record<string, string>>({});
  const [requestReviewNotes, setRequestReviewNotes] = useState<Record<string, string>>({});
  const [documentReviewNotes, setDocumentReviewNotes] = useState<Record<string, string>>({});
  const readOnly = companyRole === "read_only";
  const canReview = !companyRole || companyRole === "owner" || companyRole === "admin";
  const companies = useMemo(() => entities.filter(row => ["startup", "company"].includes(clean(row.entityType))), [entities]);
  const selectedCompanyId = companies.some(row => row.id === companyId) ? companyId : clean(companies[0]?.id);
  const selectedCompanyName = clean(companies.find(row => row.id === selectedCompanyId)?.name || "Selected company");
  const documents = useMemo(() => records
    .filter(row => row.kind === "data_room_document" && row.companyEntityId === selectedCompanyId)
    .sort((a, b) => clean(a.title).localeCompare(clean(b.title)) || Number(a.versionNumber || 1) - Number(b.versionNumber || 1)),
  [records, selectedCompanyId]);
  const requests = useMemo(() => records
    .filter(row => row.kind === "data_room_request" && row.companyEntityId === selectedCompanyId)
    .sort((a, b) => clean(a.dueDate).localeCompare(clean(b.dueDate))),
  [records, selectedCompanyId]);
  const summary = summarizeDataRoom(records, selectedCompanyId);
  const readiness = assessDataRoomReadiness(records, selectedCompanyId);
  const updateDocumentForm = (field: keyof DocumentForm, value: string) => setDocumentForm(current => ({ ...current, [field]: value }));
  const updateRequestForm = (field: keyof RequestForm, value: string) => setRequestForm(current => ({ ...current, [field]: value }));

  const saveDocument = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (readOnly) return;
    const input = { ...documentForm, companyEntityId: selectedCompanyId, status: "draft", versionNumber: 1 };
    const issues = validateDataRoomDocument(input, records);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const id = makeId(), now = new Date().toISOString();
    onChange([...records, { id, kind: "data_room_document", ...input, documentGroupId: id, previousVersionId: "", createdAt: now, updatedAt: now }]);
    setDocumentForm(emptyDocument());
    setNotice("Document record registered as a draft. No file was uploaded or shared.");
  };

  const addNextVersion = (row: RecordItem) => {
    if (readOnly) return;
    const next = nextDataRoomVersion(records, row.id);
    if (next.issues.length || !next.result) { setNotice(next.issues.join(" ")); return; }
    const id = makeId(), now = new Date().toISOString();
    onChange([...records, { id, kind: "data_room_document", ...next.result, createdAt: now, updatedAt: now }]);
    setNotice("Version " + clean(next.result.versionLabel) + " created as a draft. Add its own evidence locator before review.");
  };

  const reviewDocument = (row: RecordItem, status: "verified" | "issue") => {
    if (!canReview || readOnly) { setNotice("Only an owner or admin can review a document."); return; }
    const next = { ...row, status };
    const issues = validateDataRoomDocument(next, records.filter(item => item.id !== row.id));
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    const review: RecordItem = {
      id: makeId(), kind: "data_room_review", documentId: row.id, companyEntityId: selectedCompanyId,
      outcome: status, reviewerNotes: clean(documentReviewNotes[row.id]), evidenceRef: clean(row.evidenceRef),
      reviewedAt: now, workflowOnly: true
    };
    onChange(records.map(item => item.id === row.id ? { ...item, status, reviewedAt: now, updatedAt: now } : item).concat(review));
    setNotice("Document status recorded with an append-only workflow review entry. This is not a security audit or authenticity certification.");
  };

  const saveRequest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (readOnly) return;
    const input = { ...requestForm, companyEntityId: selectedCompanyId, status: "requested" };
    const issues = validateDataRoomRequest(input, records);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    onChange([...records, { id: makeId(), kind: "data_room_request", ...input, documentId: "", reviewNotes: "", createdAt: now, updatedAt: now }]);
    setRequestForm(emptyRequest());
    setNotice("Document request added to the manual checklist. No request was sent to an investor or external party.");
  };

  const updateRequestStatus = (row: RecordItem, status: "received" | "satisfied" | "issue" | "waived") => {
    if (readOnly) return;
    if (["satisfied", "issue", "waived"].includes(status) && !canReview) {
      setNotice("Only an owner or admin can complete, flag or waive a document request."); return;
    }
    const documentId = clean(requestLinks[row.id] || row.documentId);
    const reviewNotes = clean(requestReviewNotes[row.id] || row.reviewNotes);
    const next = { ...row, status, documentId, reviewNotes };
    const issues = validateDataRoomRequest(next, records);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    const review: RecordItem = {
      id: makeId(), kind: "data_room_review", requestId: row.id, companyEntityId: selectedCompanyId,
      outcome: status, reviewerNotes: reviewNotes, documentId, reviewedAt: now, workflowOnly: true
    };
    onChange(records.map(item => item.id === row.id ? { ...item, status, documentId, reviewNotes, updatedAt: now } : item).concat(review));
    setNotice("Document request status updated in the manual workspace register. No file was uploaded or shared.");
  };

  return <section className="ax-capital-panel" aria-label="Document intelligence and data room register">
    <div className="section-heading">
      <div><h2>Document Intelligence & Data Room Register</h2><p>Company-linked document inventory, version lineage and manual diligence checklist</p></div>
      <LockKeyhole size={20}/>
    </div>
    <div className="notice" role="note">
      <ShieldAlert size={16}/>
      <span><strong>Metadata register only.</strong> Sensitivity labels and evidence links do not enforce document permissions. This module does not upload, store, encrypt or share files.</span>
    </div>
    {companies.length === 0 ? <p className="ax-capital-empty">Create a canonical startup or company in Investor & Fund Directory before registering its documents.</p> : <>
      <div className="ax-capital-form">
        <label>Startup / company *
          <select value={selectedCompanyId} onChange={event => { setCompanyId(event.target.value); setDocumentForm(emptyDocument()); setRequestForm(emptyRequest()); }}>
            {companies.map(row => <option key={row.id} value={row.id}>{clean(row.name)}</option>)}
          </select>
        </label>
      </div>
      <div className="ax-capital-kpis">
        <article><span><FileText size={15}/> DOCUMENT RECORDS</span><strong>{summary.documentCount}</strong><small>{summary.documentGroups} version groups · {summary.verifiedCount} marked verified</small></article>
        <article><span>OPEN REQUESTS</span><strong>{summary.openRequestCount}</strong><small>{summary.overdueRequestCount} overdue by recorded due date</small></article>
        <article><span>MISSING EVIDENCE</span><strong>{summary.missingEvidenceCount}</strong><small>Registered versions without an evidence locator</small></article>
        <article><span>REGISTER COMPLETENESS</span><strong>{readiness.complete ? "Complete" : "In progress"}</strong><small>{readiness.issues.length ? readiness.issues.join(" ") : "Requests closed and every version has an evidence locator"}</small></article>
      </div>
      <nav className="ax-capital-tabs" aria-label="Document intelligence sections">
        <button type="button" className={section === "documents" ? "active" : ""} onClick={() => setSection("documents")}>Document Register</button>
        <button type="button" className={section === "requests" ? "active" : ""} onClick={() => setSection("requests")}>Request Checklist</button>
      </nav>
      {notice && <div className="notice"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss notice">×</button></div>}
      {section === "documents" && <>
        <form className="ax-capital-form" onSubmit={saveDocument}>
          <h3>Register a document reference</h3>
          <label>Document title *<input required maxLength={240} value={documentForm.title} onChange={event => updateDocumentForm("title", event.target.value)} placeholder="e.g. Certificate of Incorporation"/></label>
          <div className="form-two">
            <label>Category *<select value={documentForm.category} onChange={event => updateDocumentForm("category", event.target.value)}>{DATA_ROOM_DOCUMENT_CATEGORIES.map(item => <option key={item} value={item}>{label(item)}</option>)}</select></label>
            <label>Sensitivity label *<select value={documentForm.sensitivity} onChange={event => updateDocumentForm("sensitivity", event.target.value)}>{DATA_ROOM_SENSITIVITY.map(item => <option key={item} value={item}>{label(item)}</option>)}</select></label>
          </div>
          <div className="form-two">
            <label>Version label *<input required maxLength={80} value={documentForm.versionLabel} onChange={event => updateDocumentForm("versionLabel", event.target.value)}/></label>
            <label>Document owner<input maxLength={160} value={documentForm.owner} onChange={event => updateDocumentForm("owner", event.target.value)} placeholder="Responsible person"/></label>
          </div>
          <div className="form-two">
            <label>Document date<input type="date" value={documentForm.documentDate} onChange={event => updateDocumentForm("documentDate", event.target.value)}/></label>
            <label>Expiry date<input type="date" value={documentForm.expiryDate} onChange={event => updateDocumentForm("expiryDate", event.target.value)}/></label>
          </div>
          <label>Evidence locator<input value={documentForm.evidenceRef} onChange={event => updateDocumentForm("evidenceRef", event.target.value)} placeholder="Existing document ID or controlled repository reference"/></label>
          <label>Notes<textarea rows={2} maxLength={4000} value={documentForm.notes} onChange={event => updateDocumentForm("notes", event.target.value)} placeholder="Scope, source, limitations or handling instructions"/></label>
          <button className="primary-button" type="submit" disabled={readOnly}>Register document</button>
        </form>
        <div className="ax-capital-record-list">
          {documents.map(row => <article key={row.id}>
            <div>
              <strong>{clean(row.title)} · v{clean(row.versionLabel || row.versionNumber || "1.0")}</strong>
              <small>{label(row.category)} · {label(row.sensitivity)} · {label(row.status)} · Owner: {clean(row.owner) || "Unassigned"}</small>
              <small>Document date: {clean(row.documentDate) || "Not recorded"} · Expiry: {clean(row.expiryDate) || "Not recorded"}</small>
              <small>{clean(row.evidenceRef) || "No evidence locator recorded"}{row.notes ? " · " + clean(row.notes) : ""}</small>
              <label>Reviewer note<input aria-label={"Reviewer note for " + clean(row.title)} value={documentReviewNotes[row.id] ?? ""} onChange={event => setDocumentReviewNotes(current => ({ ...current, [row.id]: event.target.value }))} maxLength={4000} placeholder="Optional workflow note"/></label>
            </div>
            <div className="ax-capital-row-actions">
              <button type="button" className="secondary-button" disabled={readOnly} onClick={() => addNextVersion(row)}><Plus size={14}/> Add next version</button>
              {canReview && row.status !== "verified" && <button type="button" className="secondary-button" disabled={readOnly} onClick={() => reviewDocument(row, "verified")}><BadgeCheck size={14}/> Mark verified</button>}
              {canReview && row.status !== "issue" && <button type="button" className="secondary-button" disabled={readOnly} onClick={() => reviewDocument(row, "issue")}>Flag issue</button>}
            </div>
          </article>)}
          {documents.length === 0 && <p className="ax-capital-empty">No document references registered for {selectedCompanyName}.</p>}
        </div>
      </>}
      {section === "requests" && <>
        <form className="ax-capital-form" onSubmit={saveRequest}>
          <h3>Add a document request</h3>
          <label>Request title *<input required maxLength={240} value={requestForm.title} onChange={event => updateRequestForm("title", event.target.value)} placeholder="e.g. Latest audited financial statements"/></label>
          <div className="form-two">
            <label>Category *<select value={requestForm.category} onChange={event => updateRequestForm("category", event.target.value)}>{DATA_ROOM_DOCUMENT_CATEGORIES.map(item => <option key={item} value={item}>{label(item)}</option>)}</select></label>
            <label>Priority *<select value={requestForm.priority} onChange={event => updateRequestForm("priority", event.target.value)}>{DATA_ROOM_PRIORITIES.map(item => <option key={item} value={item}>{label(item)}</option>)}</select></label>
          </div>
          <div className="form-two">
            <label>Requested date *<input type="date" required value={requestForm.requestedAt} onChange={event => updateRequestForm("requestedAt", event.target.value)}/></label>
            <label>Due date<input type="date" value={requestForm.dueDate} onChange={event => updateRequestForm("dueDate", event.target.value)}/></label>
          </div>
          <label>Request owner<input maxLength={160} value={requestForm.owner} onChange={event => updateRequestForm("owner", event.target.value)} placeholder="Person responsible"/></label>
          <label>Notes<textarea rows={2} maxLength={4000} value={requestForm.notes} onChange={event => updateRequestForm("notes", event.target.value)}/></label>
          <button className="primary-button" type="submit" disabled={readOnly}>Add document request</button>
        </form>
        <div className="ax-capital-record-list">
          {requests.map(row => {
            const linked = clean(requestLinks[row.id] || row.documentId);
            return <article key={row.id}>
              <div>
                <strong>{clean(row.title)}</strong>
                <small>{label(row.category)} · {label(row.priority)} · {label(row.status)} · Owner: {clean(row.owner) || "Unassigned"}</small>
                <small>Requested: {clean(row.requestedAt)} · Due: {clean(row.dueDate) || "No due date"}</small>
                <label>Linked document
                  <select aria-label={"Linked document for " + clean(row.title)} value={linked} onChange={event => setRequestLinks(current => ({ ...current, [row.id]: event.target.value }))}>
                    <option value="">No document linked</option>
                    {documents.filter(doc => clean(doc.evidenceRef)).map(doc => <option key={doc.id} value={doc.id}>{clean(doc.title)} · v{clean(doc.versionLabel || doc.versionNumber)}</option>)}
                  </select>
                </label>
                <label>Reviewer / waiver note
                  <input aria-label={"Review note for " + clean(row.title)} value={requestReviewNotes[row.id] ?? clean(row.reviewNotes)} onChange={event => setRequestReviewNotes(current => ({ ...current, [row.id]: event.target.value }))} maxLength={4000} placeholder="Required when waiving a request"/>
                </label>
              </div>
              <div className="ax-capital-row-actions">
                <button type="button" className="secondary-button" disabled={readOnly || row.status === "received"} onClick={() => updateRequestStatus(row, "received")}>Mark received</button>
                {canReview && <button type="button" className="secondary-button" disabled={readOnly || !linked || row.status === "satisfied"} onClick={() => updateRequestStatus(row, "satisfied")}>Mark satisfied</button>}
                {canReview && <button type="button" className="secondary-button" disabled={readOnly || !clean(requestReviewNotes[row.id] ?? row.reviewNotes) || row.status === "waived"} onClick={() => updateRequestStatus(row, "waived")}>Waive with note</button>}
                {canReview && <button type="button" className="secondary-button" disabled={readOnly || row.status === "issue"} onClick={() => updateRequestStatus(row, "issue")}>Flag issue</button>}
              </div>
              {clean(row.notes) && <small>{clean(row.notes)}</small>}
            </article>;
          })}
          {requests.length === 0 && <p className="ax-capital-empty">No document requests recorded. Add a manual request above; nothing is sent externally.</p>}
        </div>
        <p className="ax-capital-footnote">Requests and statuses are internal workflow records. They do not email or notify a founder, investor, lawyer, accountant or other external party.</p>
      </>}
    </>}
  </section>;
}
