import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Bot, BrainCircuit, CheckCircle2, ChevronDown, CircleAlert, FileSearch, Loader2, RefreshCw, ShieldCheck, UploadCloud } from "lucide-react";
import "./document-agent.css";

type AgentField = {
  key: string;
  value: string;
  evidence: string;
  confidence: number;
  evidence_verified?: boolean;
  method?: string;
};

type AgentDocument = {
  file_id: string;
  filename: string;
  suggested_filename?: string;
  sha256: string;
  document_type: string;
  suggested_module: string;
  confidence: number;
  parse_status: string;
  text_preview: string;
  fields: AgentField[];
  warnings: string[];
  approval_required: boolean;
};

type AgentBatch = {
  batch_id: string;
  created_at: string;
  status: string;
  documents: AgentDocument[];
  original_files_retained: boolean;
  requested_module?: string;
  requested_directory?: string;
};

type Props = {
  modules: string[];
  onApprove: (item: AgentDocument, module: string, original: File, savedFilename?: string, directoryPath?: string) => Promise<void>;
  readOnly?: boolean;
};

const DEFAULT_ENDPOINT = "http://127.0.0.1:8765";
const KEY_ENDPOINT = "axivestra.documentAgent.endpoint";
const KEY_TOKEN = "axivestra.documentAgent.token";
const KEY_MODULE = "axivestra.documentAgent.destinationModule";
const KEY_DIRECTORY = "axivestra.documentAgent.targetDirectory";

export default function DocumentAgentPanel({ modules, onApprove, readOnly = false }: Props) {
  const [endpoint, setEndpoint] = useState(() => localStorage.getItem(KEY_ENDPOINT) || DEFAULT_ENDPOINT);
  const [token, setToken] = useState(() => localStorage.getItem(KEY_TOKEN) || "");
  const [selectedDestination, setSelectedDestination] = useState(() => localStorage.getItem(KEY_MODULE) || "");
  const [targetDirectory, setTargetDirectory] = useState(() => localStorage.getItem(KEY_DIRECTORY) || "");
  const [selectedFilenames, setSelectedFilenames] = useState<Record<string, string>>({});
  const [batches, setBatches] = useState<AgentBatch[]>([]);
  const [busy, setBusy] = useState(false);
  const [busyItem, setBusyItem] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedModules, setSelectedModules] = useState<Record<string, string>>({});

  const cleanEndpoint = endpoint.trim().replace(/\/+$/, "");
  const headers = (): Record<string, string> => token.trim() ? { "X-AXIVESTRA-Agent-Token": token.trim() } : {};
  const androidLoopback = Capacitor.getPlatform() === "android" && (cleanEndpoint.includes("127.0.0.1") || cleanEndpoint.includes("localhost"));

  useEffect(() => {
    localStorage.setItem(KEY_ENDPOINT, endpoint);
  }, [endpoint]);
  useEffect(() => {
    localStorage.setItem(KEY_TOKEN, token);
  }, [token]);
  useEffect(() => {
    localStorage.setItem(KEY_MODULE, selectedDestination);
  }, [selectedDestination]);
  useEffect(() => {
    localStorage.setItem(KEY_DIRECTORY, targetDirectory);
  }, [targetDirectory]);

  const refreshInbox = async () => {
    try {
      const response = await fetch(cleanEndpoint + "/v1/inbox", { headers: headers() });
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).detail || "Document agent is not reachable.");
      const result = await response.json();
      setBatches(Array.isArray(result.batches) ? result.batches : []);
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : String(error));
    }
  };

  useEffect(() => { void refreshInbox(); }, []);

  const analyzeFiles = async (files: File[]) => {
    if (!files.length) return;
    if (!selectedDestination || !modules.includes(selectedDestination)) {
      setNotice("Choose the AXIVESTRA destination module before selecting documents.");
      return;
    }
    if (readOnly) {
      setNotice("Read-only access cannot submit documents for analysis.");
      return;
    }
    setBusy(true);
    setNotice("Sending files to the local document agents…");
    try {
      const body = new FormData();
      body.append("requested_module", selectedDestination);
      if (targetDirectory.trim()) body.append("requested_directory", targetDirectory.trim());
      files.forEach(file => body.append("files", file, file.name));
      const response = await fetch(cleanEndpoint + "/v1/intake", {
        method: "POST", headers: headers(), body
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.detail || "Document analysis failed.");
      setBatches(current => [result as AgentBatch, ...current.filter(item => item.batch_id !== result.batch_id)]);
      setNotice("Analysis complete. Review every extracted field and choose its AXIVESTRA destination before approving.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  const approve = async (batch: AgentBatch, item: AgentDocument) => {
    const module = selectedModules[item.file_id] || batch.requested_module || selectedDestination || item.suggested_module;
    if (!module || !modules.includes(module)) {
      setNotice("Choose a valid destination module before approving.");
      return;
    }
    setBusyItem(item.file_id);
    try {
      const response = await fetch(cleanEndpoint + "/v1/inbox/" + encodeURIComponent(batch.batch_id) + "/files/" + encodeURIComponent(item.file_id), {
        headers: headers()
      });
      if (!response.ok) throw new Error("The retained source file could not be retrieved.");
      const blob = await response.blob();
      const original = new File([blob], item.filename, { type: blob.type || "application/octet-stream" });
      const savedFilename = (selectedFilenames[item.file_id] || item.suggested_filename || item.filename).trim();
      const directoryPath = (batch.requested_directory || targetDirectory).trim();
      await onApprove(item, module, original, savedFilename, directoryPath);
      const decision = await fetch(cleanEndpoint + "/v1/inbox/" + encodeURIComponent(batch.batch_id) + "/items/" + encodeURIComponent(item.file_id) + "/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers() },
        body: JSON.stringify({ module, saved_filename: savedFilename, directory_path: directoryPath })
      });
      if (!decision.ok) throw new Error("The AXIVESTRA record was saved, but the agent inbox decision could not be recorded. Refresh before retrying.");
      await refreshInbox();
      setNotice("Approved and added to " + module + ". The source file is also saved in the existing Documents vault.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : String(error));
    } finally {
      setBusyItem("");
    }
  };

  const pending = batches.reduce((total, batch) => total + batch.documents.filter(item => (item as AgentDocument & { status?: string }).status !== "approved").length, 0);

  return <section className="document-agent-panel" aria-label="AXIVESTRA document intelligence centre">
    <div className="document-agent-head">
      <div className="document-agent-brand"><span><BrainCircuit size={19}/></span><div><strong>Document Intelligence Centre</strong><small>Local multi-agent processing · evidence-linked · human approval</small></div></div>
      <div className="document-agent-status"><span className="document-agent-dot"/> {pending} awaiting review</div>
    </div>
    <div className="document-agent-config">
      <label>Local agent address<input value={endpoint} onChange={event => setEndpoint(event.target.value)} placeholder={DEFAULT_ENDPOINT}/></label>
      <label>Agent access token <input type="password" value={token} onChange={event => setToken(event.target.value)} placeholder="Paste AXIVESTRA_DOCUMENT_AGENT_TOKEN from your local .env"/></label>
      <button type="button" className="secondary-button" onClick={() => void refreshInbox()}><RefreshCw size={14}/> Refresh inbox</button>
    </div>
    {androidLoopback && <div className="document-agent-warning" role="alert">This address points to the Android phone, not your Windows PC. Set the agent address to your PC private Wi-Fi IP (for example, http://192.168.x.x:8765), bind the agent to the trusted LAN with a strong token, and allow port 8765 only on the private network.</div>}
    <label className="document-agent-destination">Choose the destination module first<select value={selectedDestination} disabled={busy || readOnly} onChange={event => setSelectedDestination(event.target.value)}><option value="">Select an AXIVESTRA module</option>{modules.map(name => <option key={name} value={name}>{name}</option>)}</select><small>The agents identify the document type and extract details. The selected module controls where approved data is routed.</small></label>
    <label className="document-agent-destination">Target folder / directory (optional)<input value={targetDirectory} disabled={busy || readOnly} onChange={event => setTargetDirectory(event.target.value)} placeholder="e.g. Title Deeds / Tax / FY 2026-27"/><small>This is the folder path you choose inside the selected AXIVESTRA module. It is stored as vault metadata, not as an unrestricted PC filesystem path.</small></label>
    <div className="document-agent-whatsapp"><strong>Import selected PDFs from WhatsApp chats or groups</strong><span>In WhatsApp, select the PDF attachments you want from any individual or group chat, tap Forward, and send them to the linked AXIVESTRA account Message yourself chat. Only files you deliberately forward are processed; AXIVESTRA does not crawl old chats or ingest every group attachment.</span></div>
    <label className={"document-agent-drop" + (busy || readOnly || !selectedDestination ? " is-disabled" : "")}>
      {busy ? <Loader2 size={22} className="document-agent-spin"/> : <UploadCloud size={23}/>}
      <span><strong>{busy ? "Processing document batch…" : "Select multiple documents for analysis"}</strong><small>Choose multiple PDFs, scanned images, Office files or ZIP archives · up to 40 files. Destination is selected above.</small></span>
      <input type="file" multiple hidden disabled={busy || readOnly || !selectedDestination} accept=".pdf,.png,.jpg,.jpeg,.webp,.tif,.tiff,.bmp,.docx,.pptx,.xlsx,.csv,.txt,.md,.html,.zip" onChange={event => { const files = Array.from(event.target.files || []); event.currentTarget.value = ""; void analyzeFiles(files); }}/>
    </label>
    {notice && <div className="document-agent-notice" role="status"><CircleAlert size={15}/><span>{notice}</span></div>}
    {batches.length === 0 ? <div className="document-agent-empty"><FileSearch size={23}/><strong>No pending documents</strong><span>Upload files here or connect your WhatsApp intake to this local agent service.</span></div> : <div className="document-agent-batches">
      {batches.map(batch => <div className="document-agent-batch" key={batch.batch_id}>
        <div className="document-agent-batch-title"><div><strong>Batch {batch.batch_id.slice(0, 8).toUpperCase()}</strong><small>{new Date(batch.created_at).toLocaleString()} · {batch.documents.length} document(s) · originals retained</small></div><span>{batch.status.replace("_", " ")}</span></div>
        {batch.documents.map(item => {
          const module = selectedModules[item.file_id] || item.suggested_module;
          const approved = (item as AgentDocument & { status?: string }).status === "approved";
          return <article className="document-agent-item" key={item.file_id}>
            <div className="document-agent-item-top"><div><strong>{item.filename}</strong><small>{item.document_type} · suggested destination: {item.suggested_module} · {(item.confidence * 100).toFixed(0)}% routing confidence · {item.parse_status}</small></div>{approved ? <span className="document-agent-approved"><CheckCircle2 size={14}/> Approved</span> : <span className="document-agent-review">Review required</span>}</div>
            <label className="document-agent-filename">Saved filename (editable)<input value={selectedFilenames[item.file_id] ?? item.suggested_filename ?? item.filename} disabled={approved || readOnly || !!busyItem} onChange={event => setSelectedFilenames(current => ({ ...current, [item.file_id]: event.target.value }))}/></label>
            {item.warnings?.length > 0 && <div className="document-agent-warning">{item.warnings.join(" ")}</div>}
            <label className="document-agent-route">Add extracted data to<select value={module} disabled={approved || readOnly || !!busyItem} onChange={event => setSelectedModules(current => ({ ...current, [item.file_id]: event.target.value }))}>
              {modules.map(name => <option key={name} value={name}>{name}</option>)}
              {!modules.includes(item.suggested_module) && <option value="All Properties">All Properties</option>}
            </select></label>
            {item.fields?.length ? <div className="document-agent-fields">{item.fields.slice(0, 20).map((field, index) => <div className="document-agent-field" key={field.key + index}>
              <div><strong>{field.key.replace(/_/g, " ")}</strong><span>{field.value}</span></div>
              <small>{field.evidence || "No evidence excerpt returned"} · {field.evidence_verified ? "source matched" : "verify manually"}</small>
            </div>)}</div> : <p className="document-agent-no-fields">No structured fields were extracted. Original text preview remains available for manual review.</p>}
            {item.text_preview && <details className="document-agent-text"><summary>View parsed text excerpt <ChevronDown size={14}/></summary><p>{item.text_preview}</p></details>}
            <div className="document-agent-item-actions">
              <button type="button" className="primary-button" disabled={readOnly || approved || !!busyItem || item.parse_status !== "parsed"} onClick={() => void approve(batch, item)}>
                {busyItem === item.file_id ? <><Loader2 size={15} className="document-agent-spin"/> Saving…</> : <><ShieldCheck size={15}/> Approve and add to module</>}
              </button>
              <small>Nothing is written to a workspace until you approve.</small>
            </div>
          </article>;
        })}
      </div>)}
    </div>}
    <div className="document-agent-foot"><Bot size={15}/> Docling parser + LangGraph specialist agents + optional local Ollama. No hosted AI or paid API is configured.</div>
  </section>;
}
