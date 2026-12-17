import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { useMemo, useState } from "react";
import JSZip from "jszip";
import { localDb } from "./lib/local-db";
import { Bot, CheckSquare, FileSearch, FileText, Printer, RefreshCw, Save, Sparkles, Square } from "lucide-react";

type DocumentItem = {
  id: string; name: string; category: string; sizeBytes: number; mimeType: string;
  property?: string; createdAt: string; notes?: string;
};
type Props = { documents: DocumentItem[]; companyId: string; companionHost?: string; companionToken?: string; onNotice: (message: string) => void };
type ExtractedSource = { name: string; content: string; pages: number; kind: string };

const MAX_SOURCE_CHARS = 90000;
const DEFAULT_MODEL = "qwen2.5:7b";

function extensionOf(name: string) {
  return name.toLowerCase().split(".").pop() || "";
}
function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(2) + " MB" : Math.max(1, Math.round(bytes / 1024)) + " KB";
}
function cleanEndpoint(value: string) {
  return value.trim().replace(/\/+$/, "");
}
function xmlText(xml: string) {
  const parsed = new DOMParser().parseFromString(xml, "application/xml");
  if (parsed.querySelector("parsererror")) throw new Error("The office document contains invalid XML.");
  return Array.from(parsed.getElementsByTagName("*"))
    .filter(node => node.localName === "t")
    .map(node => node.textContent || "")
    .join(" ")
    .replace(/\s+/g, " ").trim();
}

async function extractPdf(blob: Blob): Promise<ExtractedSource> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const worker = await import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
  const pages: string[] = [];
  for (let index = 1; index <= pdf.numPages; index += 1) {
    const page = await pdf.getPage(index);
    const content = await page.getTextContent();
    const text = content.items.map(item => "str" in item ? item.str : "").filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
    pages.push("PAGE " + index + "\n" + (text || "[No selectable text on this page; it may be a scanned image.]"));
  }
  const result = pages.join("\n\n");
  if (!result.replace(/\[No selectable text[^\]]*\]/g, "").trim()) {
    throw new Error("No selectable PDF text was found. This looks scanned/image-only; OCR is not enabled yet.");
  }
  return { name: "", content: result, pages: pdf.numPages, kind: "PDF" };
}

async function extractOffice(blob: Blob, kind: "DOCX" | "PPTX"): Promise<ExtractedSource> {
  const zip = await JSZip.loadAsync(blob);
  const names = Object.keys(zip.files).filter(name => kind === "DOCX"
    ? /^word\/(document|footnotes|endnotes)\.xml$/.test(name) || /^word\/header\d+\.xml$/.test(name) || /^word\/footer\d+\.xml$/.test(name)
    : /^ppt\/slides\/slide\d+\.xml$/.test(name)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!names.length) throw new Error("No readable " + kind + " content was found in this file.");
  const sections: string[] = [];
  for (const name of names) {
    const xml = await zip.file(name)!.async("text");
    const text = xmlText(xml);
    if (text) sections.push((kind === "PPTX" ? name.split("/").pop()?.replace(".xml", "").toUpperCase() : name.split("/").pop()?.replace(".xml", "")) + "\n" + text);
  }
  if (!sections.length) throw new Error("No text content was found in this " + kind + " file.");
  return { name: "", content: sections.join("\n\n"), pages: kind === "PPTX" ? names.length : 0, kind };
}

async function extractTextFile(blob: Blob): Promise<ExtractedSource> {
  const text = (await blob.text()).replace(/\u0000/g, "").trim();
  if (!text) throw new Error("The text file is empty.");
  return { name: "", content: text, pages: 0, kind: "Text" };
}

async function extractDocument(name: string, blob: Blob): Promise<ExtractedSource> {
  const ext = extensionOf(name);
  let result: ExtractedSource;
  if (ext === "pdf") result = await extractPdf(blob);
  else if (ext === "docx") result = await extractOffice(blob, "DOCX");
  else if (ext === "pptx") result = await extractOffice(blob, "PPTX");
  else if (["txt", "md", "csv"].includes(ext)) result = await extractTextFile(blob);
  else if (["jpg", "jpeg", "png", "webp"].includes(ext)) {
    throw new Error("Image OCR is not available yet. This file remains safely saved, but the agent cannot read its image text.");
  } else if (ext === "doc") {
    throw new Error("Legacy .doc extraction is not enabled. Save it as .docx or PDF and add that copy.");
  } else {
    throw new Error("Unsupported analysis format: ." + ext);
  }
  return { ...result, name };
}

export default function DocumentSynopsisStudio({ documents, companyId, companionHost = "", companionToken = "", onNotice }: Props) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [endpoint, setEndpoint] = useState(() => {
    try { return localStorage.getItem("axivestra.documentAgent.endpoint") || "http://127.0.0.1:11434"; } catch { return "http://127.0.0.1:11434"; }
  });
  const [model, setModel] = useState(() => {
    try { return localStorage.getItem("axivestra.documentAgent.model") || DEFAULT_MODEL; } catch { return DEFAULT_MODEL; }
  });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [runLabel, setRunLabel] = useState("");
  const [sourceReport, setSourceReport] = useState("");
  const [agentError, setAgentError] = useState("");

  const allSelected = documents.length > 0 && documents.every(document => selectedIds.includes(document.id));
  const selectedDocuments = useMemo(() => documents.filter(document => selectedIds.includes(document.id)), [documents, selectedIds]);

  const toggleAll = () => setSelectedIds(allSelected ? [] : documents.map(document => document.id));
  const toggleOne = (id: string) => setSelectedIds(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);

  const saveSettings = () => {
    try {
      localStorage.setItem("axivestra.documentAgent.endpoint", cleanEndpoint(endpoint));
      localStorage.setItem("axivestra.documentAgent.model", model.trim());
      onNotice("Document agent connection settings saved on this device.");
    } catch {
      onNotice("Browser storage is unavailable; connection settings were not saved.");
    }
  };

  const generate = async (mode: "analysis" | "synopsis") => {
    if (!selectedDocuments.length) {
      setAgentError("Select one or more saved documents first. The agent will only read the files you select.");
      return;
    }
    if (!model.trim()) {
      setAgentError("Enter the local Ollama model name, for example qwen2.5:7b.");
      return;
    }
    setBusy(true);
    setAgentError("");
    setResult("");
    setSourceReport("");
    setRunLabel(mode === "synopsis" ? "Combined synopsis" : "Selected-file analysis");
    try {
      const extracted: ExtractedSource[] = [];
      const failures: string[] = [];
      for (const item of selectedDocuments) {
        const saved = await localDb.documents.get(item.id);
        if (!saved || String(saved.companyId || "") !== companyId) {
          failures.push(item.name + ": file not found in the active workspace vault.");
          continue;
        }
        if (!saved.file) {
          failures.push(item.name + ": file bytes are missing on this device; restore the document from its backup.");
          continue;
        }
        try {
          extracted.push(await extractDocument(item.name, saved.file));
        } catch (error) {
          failures.push(item.name + ": " + (error instanceof Error ? error.message : String(error)));
        }
      }
      if (!extracted.length) throw new Error("No selected file could be read. " + failures.join(" "));
      let remaining = MAX_SOURCE_CHARS;
      const sourceText = extracted.map(source => {
        const content = source.content.slice(0, remaining);
        remaining -= content.length;
        return "===== SOURCE FILE: " + source.name + " (" + source.kind + ") =====\n" + content
          + (content.length < source.content.length ? "\n[Source text clipped because the analysis context limit was reached.]" : "");
      }).join("\n\n");
      if (remaining <= 0) onNotice("Some source text was clipped at the 90,000-character analysis limit. Select fewer files for a more complete run.");
      const endpointBase = cleanEndpoint(endpoint);
      if (!/^https?:\/\//i.test(endpointBase)) throw new Error("The Ollama URL must start with http:// or https://.");
      const instruction = mode === "synopsis"
        ? "Create one combined, evidence-grounded synopsis using ONLY the source files below. Organize it as: executive synopsis; parties/entities; key facts and terms; amounts/dates; chronology; obligations/rights; risks, gaps and contradictions; questions requiring human verification; file-by-file source index. Keep separate source attribution for each fact. Cite the filename and PDF page number where available. Do not invent missing data. Clearly label inference and uncertainty."
        : "Analyze ONLY the selected source files below. Return: document identity/type; concise summary; parties/entities; dates and amounts; clauses/terms or key points; obligations and deadlines; risks and inconsistencies; missing evidence; recommended human review actions; source references by filename and PDF page where available. Do not invent facts or silently reconcile conflicting files.";
      const requestBody = {
        model: model.trim(),
        stream: false,
        messages: [
          { role: "system", content: "You are AXIVESTRA's evidence-first document analyst. Never claim a fact unless supported by the supplied source text. Preserve exact names, dates, amounts and source distinctions. Mark anything uncertain or absent." },
          { role: "user", content: instruction + "\n\n" + sourceText }
        ],
        options: { temperature: 0.15 }
      };
      const usePairedPc = Boolean(companionHost.trim() && companionToken.trim());
      const pointsToPhoneLoopback = /^https?:\\/\\/(127\\.0\\.0\\.1|localhost)(:\\d+)?$/i.test(endpointBase);
      if (!usePairedPc && /Android/i.test(navigator.userAgent) && pointsToPhoneLoopback) {
        throw new Error("127.0.0.1 points to this Android phone, not your Windows PC. Pair this phone with Windows from WhatsApp Automation, then the document agent will use Ollama on that PC. A separate phone-only AI runtime is not bundled yet.");
      }
      let payload: { message?: string | { content?: string }; error?: string; ok?: boolean };
      const desktopApi = (window as Window & {
        estateflowWhatsApp?: {
          runDocumentAgent?: (request: { endpoint: string; model: string; messages: Array<{ role: string; content: string }> }) =>
            Promise<{ ok?: boolean; message?: string; error?: string; model?: string }>;
        };
      }).estateflowWhatsApp;
      const useDesktopIpc = !usePairedPc && typeof desktopApi?.runDocumentAgent === "function";
      const aiUrl = usePairedPc
        ? companionHost.replace(/\\/+$/, "") + "/api/ai/document-agent"
        : endpointBase + "/api/chat";
      const headers = {
        "Content-Type": "application/json",
        ...(usePairedPc ? { "X-EstateFlow-Token": companionToken } : {})
      };
      if (useDesktopIpc) {
        // Electron's main process calls local Ollama, avoiding renderer CORS restrictions.
        payload = await desktopApi!.runDocumentAgent!({
          endpoint: endpointBase,
          model: model.trim(),
          messages: requestBody.messages
        });
      } else if (usePairedPc && Capacitor.getPlatform() === "android") {
        const response = await CapacitorHttp.post({ url: aiUrl, headers, data: requestBody, connectTimeout: 30000, readTimeout: 300000 });
        const data = typeof response.data === "string"
          ? JSON.parse(response.data) as typeof payload
          : response.data as typeof payload;
        if (response.status < 200 || response.status >= 300) {
          throw new Error(data.error || "The paired Windows AI service returned HTTP " + response.status + ". Confirm Ollama is running on that PC.");
        }
        payload = data;
      } else {
        const response = await fetch(aiUrl, {
          method: "POST",
          headers,
          body: JSON.stringify(requestBody),
          ...(usePairedPc ? { signal: AbortSignal.timeout(5 * 60 * 1000) } : {})
        });
        if (!response.ok) {
          let detail = "";
          try { detail = String((await response.json() as { error?: string }).error || ""); } catch {}
          throw new Error(detail || (usePairedPc
            ? "The paired Windows AI service returned HTTP " + response.status + ". Confirm Ollama is running on that PC."
            : "Ollama returned HTTP " + response.status + ". Confirm the local service is running and the model is available."));
        }
        payload = await response.json() as typeof payload;
      }
      if (payload.error) throw new Error(payload.error);
      if (payload.ok === false) throw new Error("The local document agent rejected the request.");
      const text = String(typeof payload.message === "string" ? payload.message : payload.message?.content || "").trim();
      if (!text) throw new Error("The AI service returned an empty answer.");
      setResult(text);
      setSourceReport("Read successfully: " + extracted.map(item => item.name).join(", ")
        + (failures.length ? "\nNot analyzed: " + failures.join("\n") : ""));
      onNotice((mode === "synopsis" ? "Combined synopsis" : "Document analysis") + " generated from " + extracted.length + " selected file(s).");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setAgentError(message + (message.includes("Failed to fetch") || message.includes("NetworkError")
        ? " Check that Ollama is running, that the URL is reachable from this device, and that OLLAMA_ORIGINS permits this AXIVESTRA origin."
        : ""));
    } finally {
      setBusy(false);
    }
  };

  const downloadMarkdown = () => {
    if (!result) return;
    const content = "# " + runLabel + "\n\nGenerated by AXIVESTRA from explicitly selected vault files.\n\n" + result + "\n\n---\n" + sourceReport;
    const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "axivestra-" + (runLabel.toLowerCase().includes("synopsis") ? "combined-synopsis" : "document-analysis") + ".md";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const printResult = () => {
    if (!result) return;
    document.body.classList.add("ax-print-synopsis");
    window.print();
    window.setTimeout(() => document.body.classList.remove("ax-print-synopsis"), 1000);
  };

  return <section className="document-agent-studio">
    <div className="document-agent-heading">
      <div><span className="section-kicker">DOCUMENT INTELLIGENCE · SOURCE-BOUND AI</span><h2><Bot size={20}/> Synopsis & analysis agent</h2>
        <p>Select only the files to analyze, or select all saved files for one combined synopsis. Original vault files are never changed.</p></div>
      <span className="document-agent-count">{selectedIds.length} / {documents.length} selected</span>
    </div>
    <div className="document-agent-setup">
      {!companionHost && <label>Local AI endpoint<input value={endpoint} onChange={event => setEndpoint(event.target.value)} placeholder="http://127.0.0.1:11434"/></label>}
      <label>Ollama model<input value={model} onChange={event => setModel(event.target.value)} placeholder="qwen2.5:7b"/></label>
      <button type="button" className="secondary-button" onClick={saveSettings} disabled={busy}><Save size={14}/> Save connection</button>
    </div>
    <div className="document-agent-note"><Sparkles size={16}/><span>{companionHost ? "Connected to the paired Windows PC ("+companionHost+"). Selected document text is sent over the authenticated local companion to Ollama running on that PC; it is not sent to a paid AI API." : "On Windows, run Ollama locally. On Android, pair with the Windows companion from WhatsApp Automation so the phone uses the PC Ollama service. 127.0.0.1 on the phone is the phone itself, not the PC. A phone-only model runtime is not yet bundled."} Scanned-image OCR is not enabled yet.</span></div>
    <div className="document-agent-file-head">
      <div><strong>Vault source files</strong><small>PDF, DOCX, PPTX, TXT, CSV and Markdown text extraction</small></div>
      <button type="button" className="secondary-button" disabled={!documents.length || busy} onClick={toggleAll}>{allSelected ? <CheckSquare size={15}/> : <Square size={15}/>} {allSelected ? "Clear all" : "Select all files"}</button>
    </div>
    {documents.length ? <div className="document-agent-file-list">
      {documents.map(item => <label key={item.id} className={selectedIds.includes(item.id) ? "selected" : ""}>
        <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleOne(item.id)} disabled={busy}/>
        <span className="document-agent-file-icon"><FileText size={17}/></span>
        <span className="document-agent-file-name"><strong>{item.name}</strong><small>{item.category} · {formatBytes(item.sizeBytes)}{item.property ? " · " + item.property : ""}</small></span>
      </label>)}
    </div> : <p className="document-agent-empty">Add documents above to activate source selection and analysis.</p>}
    <div className="document-agent-actions">
      <button type="button" className="secondary-button" disabled={busy || !selectedIds.length} onClick={() => void generate("analysis")}><FileSearch size={15}/> {busy ? "Reading files…" : "Analyze selected files"}</button>
      <button type="button" className="primary-button" disabled={busy || !selectedIds.length} onClick={() => void generate("synopsis")}><Sparkles size={15}/> Create combined synopsis</button>
    </div>
    {busy && <p className="document-agent-progress"><RefreshCw size={15}/> Extracting selected files and sending their text to the configured model…</p>}
    {agentError && <div className="notice notice-warn document-agent-error" role="alert">{agentError}</div>}
    {result && <article className="document-synopsis-result">
      <div className="document-synopsis-result-head"><div><span className="section-kicker">GENERATED FROM SELECTED FILES</span><h3>{runLabel}</h3></div><div><button type="button" className="secondary-button" onClick={downloadMarkdown}><Save size={14}/> Markdown</button><button type="button" className="secondary-button" onClick={printResult}><Printer size={14}/> Print / PDF</button></div></div>
      <pre>{result}</pre>
      <small>{sourceReport}</small>
    </article>}
  </section>;
}
