import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Capacitor } from "@capacitor/core";
import { ArrowUpRight, FileText, Inbox, MessageCircle, Mic, MicOff, Save, Search, X } from "lucide-react";
import { classifyCaptureText, type CaptureClassification } from "./lib/capture-intelligence";
import { localDb, type StoredCaptureItem, type StoredDocument } from "./lib/local-db";
import { persistCaptureSource } from "./lib/capture-pipeline";
import type { IncomingSharePayload } from "./lib/android-share";

type Props = {
  onClose: () => void;
  scopeId: string;
  companyId?: string;
  onOpenWorkspace: (section: string) => void;
  incomingShare: IncomingSharePayload | null;
  onShareHandled: (shareId: string) => void;
  onSharedDocumentsSaved: (documents: Array<Omit<StoredDocument, "file" | "companyId">>) => void;
  onCreateFollowUp?: (description: string, notes: string) => void;
};

type BrowserSpeechResult = { 0: { transcript: string }; isFinal: boolean };
type BrowserSpeechEvent = { results: ArrayLike<BrowserSpeechResult> };
type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => BrowserSpeechRecognition;
  webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
};

function confidenceLabel(value: StoredCaptureItem["confidence"]): string {
  return value === "high" ? "High signal" : value === "medium" ? "Review suggested" : "Needs classification";
}

function ClassificationPreview({ result }: { result: CaptureClassification }) {
  return <div className="ax-capture-classification">
    <div className="ax-capture-classification-head"><span>Suggested destination</span><strong>{result.primary.label}</strong></div>
    {result.related.length > 0 && <div className="ax-capture-tags">{result.related.map(route => <span key={route.key}>{route.label}</span>)}</div>}
    <div className="ax-capture-meta">
      <span>{result.documentType}</span>
      <span>{result.confidence} confidence</span>
    </div>
    {(result.facts.amounts.length > 0 || result.facts.areas.length > 0 || result.facts.phones.length > 0 || result.facts.emails.length > 0) && <div className="ax-capture-facts">
      {result.facts.areas.map(value => <span key={value}>{value}</span>)}
      {result.facts.amounts.map(value => <span key={value}>{value}</span>)}
      {result.facts.phones.map(value => <span key={value}>{value}</span>)}
      {result.facts.emails.map(value => <span key={value}>{value}</span>)}
    </div>}
    <p>Suggested routing only. AXIVESTRA will not create or overwrite a business record until the relevant matching and review step is connected.</p>
  </div>;
}

export default function CaptureInbox({ onClose, scopeId, companyId, onOpenWorkspace, incomingShare, onShareHandled, onSharedDocumentsSaved, onCreateFollowUp }: Props) {
  const [tab, setTab] = useState<"capture" | "inbox">("capture");
  const [text, setText] = useState("");
  const [items, setItems] = useState<StoredCaptureItem[]>([]);
  const [search, setSearch] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [captureSource, setCaptureSource] = useState<"manual" | "voice">("manual");
  const speechRef = useRef<BrowserSpeechRecognition | null>(null);
  const [shareProcessing, setShareProcessing] = useState(false);
  const [sharedContext, setSharedContext] = useState("");

  const classification = useMemo(() => text.trim() ? classifyCaptureText(text) : null, [text]);

  const refresh = async () => {
    try {
      const records = await localDb.captureItems.where("scopeId").equals(scopeId).toArray();
      setItems(records.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 100));
    } catch {
      setError("Could not read the local Capture Inbox. Please close and reopen it, then try again.");
    }
  };

  useEffect(() => {
    void refresh();
    return () => {
      speechRef.current?.stop();
      speechRef.current = null;
    };
  }, [scopeId]);

  useEffect(() => {
    if (incomingShare?.id) {
      const context = [
        incomingShare.subject ? "Subject: " + incomingShare.subject : "",
        incomingShare.text || "",
        ...(incomingShare.files || []).map(file => "Attachment: " + file.name + (file.mimeType ? " (" + file.mimeType + ")" : ""))
      ].filter(Boolean).join("\\n");
      setSharedContext(context);
      if (incomingShare.text?.trim()) setText(current => current.trim() ? current : incomingShare.text);
      void processIncomingShare(incomingShare);
    }
  }, [incomingShare?.id]);

  const closeCapture = () => {
    speechRef.current?.stop();
    speechRef.current = null;
    setListening(false);
    onClose();
  };

  const processIncomingShare = async (payload: IncomingSharePayload) => {
    if (shareProcessing || !payload.id) return;
    setShareProcessing(true);
    setError("");
    try {
      const now = new Date().toISOString();
      const shareFiles = payload.files || [];
      const stored: StoredDocument[] = [];
      const fileErrors: string[] = [];
      for (let index = 0; index < shareFiles.length; index += 1) {
        const sharedFile = shareFiles[index];
        if (!sharedFile.filePath) {
          fileErrors.push(sharedFile.name + ": " + (sharedFile.error || "The shared file was not copied by Android."));
          continue;
        }
        try {
          const fileUrl = Capacitor.convertFileSrc(sharedFile.filePath);
          const response = await fetch(fileUrl);
          if (!response.ok) throw new Error("Android could not reopen this shared file (" + response.status + ").");
          const blob = await response.blob();
          if (!blob.size && sharedFile.sizeBytes > 0) throw new Error("The shared file was empty after transfer.");
          const id = "android-share-" + payload.id + "-" + index;
          stored.push({
            id,
            companyId: companyId || undefined,
            propertyId: "",
            property: "",
            contactId: "",
            name: sharedFile.name,
            category: "Android shared attachment",
            storagePath: "local-vault:" + id,
            mimeType: sharedFile.mimeType || blob.type || "application/octet-stream",
            sizeBytes: blob.size,
            expiresOn: "",
            notes: "User-selected Android Share to AXIVESTRA import. " + (payload.subject ? "Shared subject: " + payload.subject + ". " : "") + "Original file retained in the local document vault.",
            createdAt: now,
            file: blob
          });
        } catch (fileError) {
          fileErrors.push(sharedFile.name + ": " + (fileError instanceof Error ? fileError.message : String(fileError)));
        }
      }

      if (stored.length) await localDb.documents.bulkPut(stored);
      if (stored.length) {
        onSharedDocumentsSaved(stored.map(({ file: _file, companyId: _companyId, ...record }) => record));
      }

      const sourceText = [
        payload.subject,
        payload.text,
        stored.length ? "Attachments saved to AXIVESTRA Document Vault: " + stored.map(item => item.name).join(", ") : "",
        fileErrors.length ? "Attachments requiring review: " + fileErrors.join(" | ") : ""
      ].filter(Boolean).join("\n\n");
      if (!sourceText.trim()) throw new Error("The shared item contained no readable text or files. " + fileErrors.join(" | "));
      await persistCaptureSource({
        source: "other",
        sourceLabel: "Android Share · " + (stored.length ? stored.length + " attachment(s)" : "text item"),
        text: sourceText,
        scopeId,
        companyId,
        sourceKey: "android-share:" + payload.id,
        sourceRef: stored[0]?.storagePath,
        linkedDocumentIds: stored.map(item => item.id),
        extractionMethod: "other"
      });
      setTab("inbox");
      setSaved(true);
      setText(sourceText);
      onShareHandled(payload.id);
      await refresh();
      if (fileErrors.length) setError("Shared content was captured, but some attachments need review: " + fileErrors.join(" | "));
    } catch (shareError) {
      setError("The Android share could not be fully imported. " + (shareError instanceof Error ? shareError.message : String(shareError)) + " The pending share has been retained; retry it below.");
    } finally {
      setShareProcessing(false);
    }
  };

  const toggleVoiceCapture = () => {
    if (speechRef.current) {
      speechRef.current.stop();
      speechRef.current = null;
      setListening(false);
      return;
    }
    const speechWindow = window as SpeechWindow;
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice transcription is not available in this browser. You can still type or paste the note.");
      return;
    }
    const baseText = text.trim();
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = event => {
      const transcript = Array.from({ length: event.results.length }, (_, index) => event.results[index][0].transcript).join(" ").trim();
      setText((baseText ? baseText + "\n" : "") + transcript);
      setCaptureSource("voice");
      setSaved(false);
    };
    recognition.onerror = () => {
      setError("Voice transcription stopped. Check microphone permission and the speech service available on this device.");
      setListening(false);
      speechRef.current = null;
    };
    recognition.onend = () => {
      setListening(false);
      speechRef.current = null;
    };
    try {
      setError("");
      recognition.start();
      speechRef.current = recognition;
      setListening(true);
      setCaptureSource("voice");
    } catch {
      setError("The microphone could not be started. Check browser permission and try again.");
      speechRef.current = null;
      setListening(false);
    }
  };

  const save = async () => {
    const originalText = text.trim();
    if (!originalText) return;
    if (speechRef.current) {
      speechRef.current.stop();
      speechRef.current = null;
      setListening(false);
    }
    setError("");
    try {
      await persistCaptureSource({
        source: captureSource,
        sourceLabel: captureSource === "voice" ? "Voice note · captured inside AXIVESTRA" : "Captured inside AXIVESTRA",
        text: originalText,
        scopeId,
        companyId,
        extractionMethod: captureSource === "voice" ? "voice-transcription" : "manual"
      });
      setText("");
      setSaved(true);
      setTab("inbox");
      await refresh();
    } catch {
      setError("Capture could not be saved on this device. Check available storage and try again.");
    }
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return items.filter(item => !term || [item.originalText, item.primaryCategory, item.documentType, ...item.secondaryCategories].join(" ").toLocaleLowerCase().includes(term));
  }, [items, search]);

  return createPortal(<div className="ax-universal-overlay ax-capture-overlay" onMouseDown={event => { if (event.target === event.currentTarget) closeCapture(); }}>
    <section className="ax-capture-panel" role="dialog" aria-modal="true" aria-label="AXIVESTRA Capture Inbox">
      <header className="ax-capture-header">
        <div><span className="ax-capture-eyebrow">AXIVESTRA · UNIVERSAL INTAKE</span><h2>Capture Inbox</h2><p>Save the information now. Complete and connect it later.</p></div>
        <button type="button" aria-label="Close capture inbox" onClick={closeCapture}><X size={19}/></button>
      </header>
      {incomingShare && <div className="ax-capture-share-banner" role="status">
        <strong>{shareProcessing ? "Importing shared item…" : "Received from Android Share"}</strong>
        <span>{incomingShare.text ? "Text received" : ""}{incomingShare.files?.length ? (incomingShare.text ? " · " : "") + incomingShare.files.length + " attachment(s)" : ""}</span>
        {!shareProcessing && error && <button type="button" onClick={() => void processIncomingShare(incomingShare)}>Retry import</button>}
        {!shareProcessing && onCreateFollowUp && <button type="button" onClick={() => onCreateFollowUp("Follow up · shared item", sharedContext || incomingShare.text || "Shared from Android into AXIVESTRA Capture Inbox.")}>Create follow-up</button>}
      </div>}
      <nav className="ax-capture-tabs" aria-label="Capture views">
        <button type="button" className={tab === "capture" ? "active" : ""} onClick={() => setTab("capture")}> <Save size={14}/> Capture</button>
        <button type="button" className={tab === "inbox" ? "active" : ""} onClick={() => { setTab("inbox"); void refresh(); }}><Inbox size={14}/> Inbox <span>{items.length}</span></button>
      </nav>
      {tab === "capture" && <div className="ax-capture-source-actions">
        <button type="button" onClick={() => { onClose(); onOpenWorkspace("WhatsApp Automation"); }}><MessageCircle size={15}/> Import WhatsApp export <ArrowUpRight size={13}/></button>
        <button type="button" onClick={() => { onClose(); onOpenWorkspace("Documents"); }}><FileText size={15}/> Analyze documents / create synopsis <ArrowUpRight size={13}/></button>
        <span>Completed imports and generated synopses are added to this Inbox with links to their source evidence.</span>
      </div>}
      {tab === "capture" ? <div className="ax-capture-compose">
        <label htmlFor="ax-capture-text">Paste a message, meeting note or synopsis text</label>
        <div className="ax-capture-voice-row">
          <button type="button" className={listening ? "is-listening" : ""} aria-pressed={listening} onClick={toggleVoiceCapture}>{listening ? <><MicOff size={14}/> Stop voice note</> : <><Mic size={14}/> Record voice note</>}</button>
          <span>Device speech service · internet may be required</span>
        </div>
        <textarea id="ax-capture-text" value={text} onChange={event => { setText(event.target.value); setSaved(false); }} placeholder="Example: Received a project synopsis for 12 acres near Bengaluru. Project cost ₹85 crore, investor requirement ₹25 crore and landowner proposes a joint venture…"/>
        {classification && <ClassificationPreview result={classification}/>}
        {saved && <p className="ax-capture-saved">Saved to this device's AXIVESTRA Capture Inbox.</p>}
        {error && <p className="ax-capture-error" role="alert">{error}</p>}
        <div className="ax-capture-compose-footer"><span>Stored locally on this device. No automatic cloud upload.</span><div><button type="button" disabled={!text.trim()} onClick={() => void save()}><Save size={15}/> Save capture</button>{onCreateFollowUp && (text.trim() || sharedContext) && <button type="button" onClick={() => onCreateFollowUp(text.trim() ? text.trim().slice(0,100) : "Follow up · shared item", sharedContext || "Captured in AXIVESTRA Capture Inbox:\\n" + text.trim())}>Remind me</button>}</div></div>
      </div> : <div className="ax-capture-inbox">
        <div className="ax-capture-search"><Search size={15}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search captured information…"/></div>
        {filtered.length ? <div className="ax-capture-list">{filtered.map(item => <article className="ax-capture-item" key={item.id}>
          <div className="ax-capture-item-top"><span><FileText size={14}/> {item.documentType}</span><strong className={`confidence-${item.confidence}`}>{confidenceLabel(item.confidence)}</strong></div>
          <h3>{item.primaryCategory}</h3>
          {item.secondaryCategories.length > 0 && <div className="ax-capture-tags">{item.secondaryCategories.map(label => <span key={label}>{label}</span>)}</div>}
          <p>{item.originalText}</p>
          <footer><span>{new Date(item.createdAt).toLocaleString()}</span><span>{item.sourceLabel || item.source}</span></footer>
          {(item.linkedDocumentIds?.length || item.sourceRef) ? <small className="ax-capture-evidence">Source evidence linked · {item.linkedDocumentIds?.length || 1} vault item(s){item.truncated ? " · preview shortened" : ""}</small> : null}
        </article>)}</div> : <div className="ax-capture-empty">No captures yet. Save a message or synopsis and it will appear here.</div>}
      </div>}
      <footer className="ax-capture-bottom"><span><strong>Important:</strong> classification is a suggestion, not verification or a business-record update.</span><button type="button" onClick={closeCapture}>Done</button></footer>
    </section>
  </div>, document.body);
}
