import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { useMemo, useState } from "react";
import JSZip from "jszip";
import { localDb } from "./lib/local-db";
import { buildOfflineEvidenceReport, chunkExtractedSources } from "./lib/document-evidence-index.mjs";
import { Bot, CheckSquare, FileSearch, FileText, Printer, RefreshCw, Save, Sparkles, Square, Layers, ShieldCheck } from "lucide-react";

type DocumentItem = {
  id: string; name: string; category: string; sizeBytes: number; mimeType: string;
  property?: string; createdAt: string; notes?: string;
};
type Props = { documents: DocumentItem[]; companyId: string; companionHost?: string; companionToken?: string; onNotice: (message: string) => void };
type ExtractedSource = { name: string; content: string; pages: number; kind: string };
type AgentProvider = "ollama" | "openai-compatible";
type AiAgent = { id: string; role: string; provider: AgentProvider; endpoint: string; model: string; apiKey: string };

const AGENT_ROLES = [
  "Document identity & fact extraction",
  "Financial & numerical audit",
  "Legal & obligation review",
  "Cross-document contradiction audit"
];
const DEFAULT_AGENTS: AiAgent[] = [
  { id: "facts", role: AGENT_ROLES[0], provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "qwen2.5:7b", apiKey: "" },
  { id: "finance", role: AGENT_ROLES[1], provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "deepseek-r1:8b", apiKey: "" },
  { id: "legal", role: AGENT_ROLES[2], provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "llama3.1:8b", apiKey: "" },
  { id: "cross", role: AGENT_ROLES[3], provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "mistral-nemo:12b", apiKey: "" }
];
const AGENT_GUIDANCE: Record<string, string> = {
  "Document identity & fact extraction": "Extract document identity, parties, entities, identifiers, exact dates, document references and source locations. Do not infer a party's role unless the document states it.",
  "Financial & numerical audit": "Audit monetary amounts, currency, tax, interest, payments, calculations, balances and financial dates. Preserve units and distinguish stated amounts from calculations.",
  "Legal & obligation review": "Identify clauses, representations, obligations, rights, deadlines, conditions, signatures, registrations and legal references. Do not present a final legal opinion.",
  "Cross-document contradiction audit": "Compare source files for conflicting names, dates, amounts, account/property identifiers, versions, missing pages, duplicates and unsupported assertions. Quote both sources when they disagree."
};
const MAX_AGENT_CHUNK_CHARS = 18000;

function loadAgentSettings(): AiAgent[] {
  try {
    const saved = JSON.parse(localStorage.getItem("axivestra.documentAgent.agents.v1") || "[]") as Partial<AiAgent>[];
    if (!Array.isArray(saved)) return DEFAULT_AGENTS;
    return DEFAULT_AGENTS.map(defaultAgent => {
      const previous = saved.find(item => item.id === defaultAgent.id);
      return previous ? { ...defaultAgent, ...previous, role: defaultAgent.role, apiKey: "" } as AiAgent : defaultAgent;
    });
  } catch { return DEFAULT_AGENTS; }
}

async function callBrowserAgent(agent: AiAgent, messages: Array<{ role: string; content: string }>) {
  const system = messages.find(message => message.role === "system")?.content || "You are an evidence-first document analyst.";
  const user = messages.find(message => message.role === "user")?.content || "";
  const roleSystem = system + "\n\nSPECIALIST ROLE: " + agent.role + "\n" + AGENT_GUIDANCE[agent.role]
    + "\nCite source filename and page/section. Separate fact, calculation, inference and unknown. Never invent information or silently reconcile conflicts.";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  let url = agent.endpoint.trim().replace(/\\/+$/, "");
  let body: Record<string, unknown>;
  if (agent.provider === "ollama") {
    url += "/api/chat";
    body = { model: agent.model, stream: false, messages: [{ role: "system", content: roleSystem }, { role: "user", content: user }], options: { temperature: 0.1 } };
  } else {
    url = /\\/chat\\/completions$/i.test(url) ? url : url + (/\\/v\\d+$/i.test(url) ? "/chat/completions" : "/v1/chat/completions");
    if (agent.apiKey.trim()) headers.Authorization = "Bearer " + agent.apiKey.trim();
    body = { model: agent.model, stream: false, messages: [{ role: "system", content: roleSystem }, { role: "user", content: user }], temperature: 0.1 };
  }
  const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(5 * 60 * 1000) });
  if (!response.ok) throw new Error("HTTP " + response.status + " from " + agent.role);
  const result = await response.json() as { message?: { content?: string }; choices?: Array<{ message?: { content?: string } }> };
  const answer = agent.provider === "ollama" ? result.message?.content : result.choices?.[0]?.message?.content;
  if (!String(answer || "").trim()) throw new Error("Empty response from " + agent.model);
  return String(answer).trim();
}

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
  const [agents, setAgents] = useState<AiAgent[]>(loadAgentSettings);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [runLabel, setRunLabel] = useState("");
  const [sourceReport, setSourceReport] = useState("");
  const [agentError, setAgentError] = useState("");
  const [progress, setProgress] = useState("");
  const [agentSummary, setAgentSummary] = useState("");

  const updateAgent = (id: string, patch: Partial<AiAgent>) => {
    setAgents(current => current.map(agent => agent.id === id ? { ...agent, ...patch } : agent));
  };

  const allSelected = documents.length > 0 && documents.every(document => selectedIds.includes(document.id));
  const selectedDocuments = useMemo(() => documents.filter(document => selectedIds.includes(document.id)), [documents, selectedIds]);

  const toggleAll = () => setSelectedIds(allSelected ? [] : documents.map(document => document.id));
  const toggleOne = (id: string) => setSelectedIds(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);

  const saveSettings = () => {
    try {
      localStorage.setItem("axivestra.documentAgent.agents.v1", JSON.stringify(agents.map(({ apiKey, ...config }) => config)));
      onNotice("Four specialist AI agent configurations saved. API keys are kept in memory only and are not written to browser storage.");
    } catch {
      onNotice("Browser storage is unavailable; AI agent configurations were not saved.");
    }
  };

  const generate = async (mode: "analysis" | "synopsis") => {
    if (!selectedDocuments.length) {
      setAgentError("Select one or more saved documents first. Only those selected files will be read.");
      return;
    }
    setBusy(true);
    setAgentError("");
    setResult("");
    setSourceReport("");
    setAgentSummary("");
    setProgress("Reading selected vault documents…");
    setRunLabel(mode === "synopsis" ? "Multi-AI combined synopsis" : "Multi-AI selected-file analysis");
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
          failures.push(item.name + ": file bytes are missing on this device; restore it from backup.");
          continue;
        }
        try {
          extracted.push(await extractDocument(item.name, saved.file));
        } catch (error) {
          failures.push(item.name + ": " + (error instanceof Error ? error.message : String(error)));
        }
      }
      if (!extracted.length) throw new Error("No selected file could be read. " + failures.join(" "));
      const chunks = chunkExtractedSources(extracted, MAX_AGENT_CHUNK_CHARS);
      if (!chunks.length) throw new Error("The selected files contained no extractable text.");
      const selectedAgents = agents.map(agent => ({ ...agent, endpoint: cleanEndpoint(agent.endpoint), model: agent.model.trim(), apiKey: agent.apiKey.trim() }));
      const distinctAgents = new Set(selectedAgents.map(agent => [agent.provider, agent.endpoint, agent.model].join("|")));
      if (selectedAgents.length < 2 || distinctAgents.size < 2) {
        throw new Error("Configure at least two different AI models/providers. A single model is not counted as multi-AI analysis.");
      }
      const instruction = mode === "synopsis"
        ? "Create a source-grounded synopsis of this source chunk. Extract exact parties/entities, facts, amounts, dates, chronology, rights/obligations, risks, gaps and contradictions. Cite filename and PDF page. State clearly that this is a partial chunk, not the whole case. Do not invent or silently reconcile information."
        : "Analyze this source chunk only. Return document identity/type; parties/entities; exact dates and amounts; clauses/terms or key points; obligations/deadlines; risks/inconsistencies; missing evidence; human-review actions; source references by filename and PDF page. State clearly that this is a partial chunk, not the whole case.";
      const desktopApi = (window as Window & {
        estateflowWhatsApp?: {
          runDocumentAgent?: (request: { agents: AiAgent[]; messages: Array<{ role: string; content: string }> }) =>
            Promise<{ ok?: boolean; message?: string; error?: string; agents?: Array<{ role: string; provider: string; model: string; ok: boolean; error?: string }> }>;
        };
      }).estateflowWhatsApp;
      const usePairedPc = Boolean(companionHost.trim() && companionToken.trim());
      const useDesktopIpc = !usePairedPc && typeof desktopApi?.runDocumentAgent === "function";
      const reports: string[] = [];
      const agentFailures = new Map<string, number>();
      const agentSuccesses = new Map<string, number>();
      let lastError = "";
      for (const chunk of chunks) {
        setProgress("Running four specialist agents · source chunk " + chunk.index + " of " + chunks.length + "…");
        const messages = [
          { role: "system", content: "You are part of AXIVESTRA's multi-agent evidence-first document analysis team. Never claim a fact unless it is supported by the supplied source text. Preserve exact names, dates, amounts and page references. Mark uncertainty." },
          { role: "user", content: instruction + "\n\n" + chunk.text }
        ];
        let payload: { ok?: boolean; message?: string; error?: string; agents?: Array<{ role: string; provider: string; model: string; ok: boolean; error?: string }> };
        if (useDesktopIpc) {
          payload = await desktopApi!.runDocumentAgent!({ agents: selectedAgents, messages });
        } else if (usePairedPc && Capacitor.getPlatform() === "android") {
          const aiUrl = companionHost.replace(/\\/+$/, "") + "/api/ai/document-agent";
          const response = await CapacitorHttp.post({
            url: aiUrl,
            headers: { "Content-Type": "application/json", "X-EstateFlow-Token": companionToken },
            data: { agents: selectedAgents, messages },
            connectTimeout: 30000,
            readTimeout: 300000
          });
          const data = typeof response.data === "string" ? JSON.parse(response.data) as typeof payload : response.data as typeof payload;
          if (response.status < 200 || response.status >= 300) throw new Error(data.error || "The paired Windows AI gateway returned HTTP " + response.status + ".");
          payload = data;
        } else {
          const results = await Promise.all(selectedAgents.map(async agent => {
            try {
              const answer = await callBrowserAgent(agent, messages);
              return { role: agent.role, provider: agent.provider, model: agent.model, ok: true, answer };
            } catch (error) {
              return { role: agent.role, provider: agent.provider, model: agent.model, ok: false, error: error instanceof Error ? error.message : String(error) };
            }
          }));
          const successful = results.filter(agent => agent.ok);
          payload = {
            ok: successful.length >= 2,
            message: successful.length >= 2 ? results.map(agent => agent.ok
              ? "## " + agent.role + " — " + agent.provider + " / " + agent.model + "\n\n" + agent.answer
              : "## " + agent.role + " — UNAVAILABLE\n\n" + agent.error).join("\n\n") : "",
            error: successful.length >= 2 ? "" : "Only " + successful.length + " of " + results.length + " AI agents responded.",
            agents: results.map(({ answer, ...status }) => status)
          };
        }
        for (const status of payload.agents || []) {
          const key = status.role + " · " + status.model;
          const map = status.ok ? agentSuccesses : agentFailures;
          map.set(key, (map.get(key) || 0) + 1);
        }
        if (payload.ok && payload.message) {
          reports.push("## Source chunk " + chunk.index + " — " + chunk.sourceName + " (part " + chunk.part + ")\n\n" + payload.message);
        } else {
          lastError = payload.error || "Fewer than two AI agents returned results for this source chunk.";
        }
      }
      const offlineIndex = buildOfflineEvidenceReport(extracted, failures);
      const aiReport = reports.length
        ? "# AXIVESTRA multi-AI analysis\n\nProcessed " + chunks.length + " source chunks from " + extracted.length + " selected documents. AI results below are grouped by source chunk and specialist; the offline evidence index follows for complete extracted-source navigation.\n\n" + reports.join("\n\n---\n\n")
        : "";
      const summary = [...new Set([...agentSuccesses.keys(), ...agentFailures.keys()])].map(key =>
        key + ": " + (agentSuccesses.get(key) || 0) + " chunk(s) passed" + ((agentFailures.get(key) || 0) ? ", " + agentFailures.get(key) + " chunk(s) unavailable" : "")
      ).join("\n");
      setAgentSummary(summary || "No AI agent responded. The offline evidence index was generated instead.");
      setResult((aiReport ? aiReport + "\n\n---\n\n" : "") + offlineIndex);
      setSourceReport("Read successfully: " + extracted.map(item => item.name).join(", ")
        + "\nProcessed without the previous 90,000-character truncation: " + chunks.length + " lossless source chunk(s)."
        + (failures.length ? "\nNot analyzed: " + failures.join("\n") : ""));
      if (!reports.length) {
        setAgentError("No two distinct AI agents responded. An offline source evidence index has been generated instead. " + lastError);
        onNotice("Offline evidence index generated. Connect at least two distinct AI models to run multi-AI review.");
      } else if (reports.length < chunks.length) {
        setAgentError((chunks.length - reports.length) + " source chunk(s) did not receive two AI responses. Their extracted facts remain in the offline evidence index. " + lastError);
        onNotice("Partial multi-AI analysis and complete offline evidence index generated.");
      } else {
        onNotice("Four-role multi-AI analysis completed across " + chunks.length + " source chunk(s).");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const offline = (() => {
        try { return buildOfflineEvidenceReport([], [message]); } catch { return "# Offline evidence index unavailable\n\n" + message; }
      })();
      setResult(offline);
      setAgentError(message);
      onNotice("AI setup or analysis failed. A diagnostic evidence report was created where possible.");
    } finally {
      setProgress("");
      setBusy(false);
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
      const pointsToPhoneLoopback = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(endpointBase);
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
        ? companionHost.replace(/\/+$/, "") + "/api/ai/document-agent"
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
    <div className="document-agent-setup document-agent-multi-setup">
      <div className="document-agent-multi-heading">
        <div><strong><Layers size={15}/> Four-agent review team</strong><small>Distinct models examine facts, finances, legal terms and cross-document inconsistencies in parallel.</small></div>
        <button type="button" className="secondary-button" onClick={saveSettings} disabled={busy}><Save size={14}/> Save agent settings</button>
      </div>
      <div className="document-agent-agent-grid">
        {agents.map((agent, index) => <fieldset className="document-agent-agent" key={agent.id}>
          <legend>{String(index + 1).padStart(2, "0")} · {agent.role}</legend>
          <label>Provider
            <select value={agent.provider} disabled={busy} onChange={event => updateAgent(agent.id, { provider: event.target.value as AgentProvider })}>
              <option value="ollama">Ollama · open-source local runtime</option>
              <option value="openai-compatible">OpenAI-compatible endpoint</option>
            </select>
          </label>
          <label>Endpoint
            <input value={agent.endpoint} disabled={busy} onChange={event => updateAgent(agent.id, { endpoint: event.target.value })} placeholder="http://127.0.0.1:11434 or https://provider/v1"/>
          </label>
          <label>Model
            <input value={agent.model} disabled={busy} onChange={event => updateAgent(agent.id, { model: event.target.value })} placeholder="Distinct model name"/>
          </label>
          {agent.provider === "openai-compatible" && <label>API key (session only)
            <input type="password" autoComplete="off" value={agent.apiKey} disabled={busy} onChange={event => updateAgent(agent.id, { apiKey: event.target.value })} placeholder="Required by most hosted providers"/>
          </label>}
        </fieldset>)}
      </div>
    </div>
    <div className="document-agent-note"><ShieldCheck size={16}/><span>Multi-AI mode requires at least two different provider/endpoint/model configurations to respond. Default models are open-source Ollama model tags; install them on the Windows PC, or configure secure HTTPS OpenAI-compatible endpoints. API keys are used for the current session only and are not saved in browser storage. If AI services are offline, AXIVESTRA still creates a deterministic offline evidence index. Original vault files are never changed. Scanned-image OCR and legacy .doc extraction are not enabled in this build.</span></div>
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
    {busy && <p className="document-agent-progress"><RefreshCw size={15}/> {progress}</p>}
    {agentSummary && <div className="document-agent-summary"><strong>Agent run status</strong><pre>{agentSummary}</pre></div>}
    {agentError && <div className="notice notice-warn document-agent-error" role="alert">{agentError}</div>}
    {result && <article className="document-synopsis-result">
      <div className="document-synopsis-result-head"><div><span className="section-kicker">GENERATED FROM SELECTED FILES</span><h3>{runLabel}</h3></div><div><button type="button" className="secondary-button" onClick={downloadMarkdown}><Save size={14}/> Markdown</button><button type="button" className="secondary-button" onClick={printResult}><Printer size={14}/> Print / PDF</button></div></div>
      <pre>{result}</pre>
      <small>{sourceReport}</small>
    </article>}
  </section>;
}
