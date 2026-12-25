import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { useMemo, useState } from "react";
import JSZip from "jszip";
import { createWorker } from "tesseract.js";
import * as XLSX from "xlsx";
import { localDb } from "./lib/local-db";
import { buildProfessionalSynopsis, chunkExtractedSources, parseSourcePages, scoreTextLayerQuality } from "./lib/document-evidence-index.mjs";
import { Bot, CheckSquare, FileSearch, FileText, Printer, RefreshCw, Save, Sparkles, Square, Layers, ShieldCheck } from "lucide-react";

type DocumentItem = {
  id: string; name: string; category: string; sizeBytes: number; mimeType: string;
  property?: string; createdAt: string; notes?: string;
};
type Props = {
  documents: DocumentItem[];
  companyId: string;
  companionHost?: string;
  companionToken?: string;
  pairingBusy?: boolean;
  onPairWithWindows?: () => Promise<void> | void;
  onCapture?: (capture: {
    text: string;
    sourceLabel: string;
    sourceRefs: string[];
    extractionMethod: "document-synopsis" | "document-ai-review";
  }) => Promise<void> | void;
  onNotice: (message: string) => void;
};
type VisualPage = { page: number; imageBase64: string; ocrText: string };
type ExtractedSource = { name: string; content: string; pages: number; kind: string; vaultCategory?: string; ocrPages?: number; visualPages?: VisualPage[] };
export type WhatsAppAttachmentExtraction = { name: string; content: string; kind: string; pages: number; ocrPages: number; error?: string };
type OcrWorker = Awaited<ReturnType<typeof createWorker>>;
type AgentMessage = { role: string; content: string; images?: string[] };
type AgentProvider = "ollama" | "openai-compatible";
type AiAgent = { id: string; role: string; provider: AgentProvider; endpoint: string; model: string; apiKey: string };

const AGENT_ROLES = [
  "Document identity & fact extraction",
  "Financial & numerical audit",
  "Legal & obligation review",
  "Cross-document contradiction audit",
  "Visual document & layout analysis"
];
const DEFAULT_AGENTS: AiAgent[] = [
  { id: "facts", role: AGENT_ROLES[0], provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "qwen2.5:7b", apiKey: "" },
  { id: "finance", role: AGENT_ROLES[1], provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "deepseek-r1:8b", apiKey: "" },
  { id: "legal", role: AGENT_ROLES[2], provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "llama3.1:8b", apiKey: "" },
  { id: "cross", role: AGENT_ROLES[3], provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "mistral-nemo:12b", apiKey: "" },
  { id: "visual", role: AGENT_ROLES[4], provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "qwen2.5vl:3b", apiKey: "" }
];
const AGENT_GUIDANCE: Record<string, string> = {
  "Document identity & fact extraction": "Extract document identity, parties, entities, identifiers, exact dates, document references and source locations. Do not infer a party's role unless the document states it.",
  "Financial & numerical audit": "Audit monetary amounts, currency, tax, interest, payments, calculations, balances and financial dates. Preserve units and distinguish stated amounts from calculations.",
  "Legal & obligation review": "Identify clauses, representations, obligations, rights, deadlines, conditions, signatures, registrations and legal references. Do not present a final legal opinion.",
  "Cross-document contradiction audit": "Compare source files for conflicting names, dates, amounts, account/property identifiers, versions, missing pages, duplicates and unsupported assertions. Quote both sources when they disagree.",
  "Visual document & layout analysis": "Inspect the attached page images and OCR. Identify document type, layout, columns, tables, logos, seals, stamps, signatures, handwriting, checkboxes, QR/barcodes, charts, diagrams, maps, page orientation and scripts. Describe spatial relationships and transcribe only legible text. Label uncertainty. Do not authenticate identities or signatures."
};
const MAX_AGENT_CHUNK_CHARS = 100000;
const DEFAULT_OCR_LANGUAGES = "eng";
const VISUAL_AGENT_ROLE = "Visual document & layout analysis";
const sourceExtractionCache = new Map<string, ExtractedSource>();
const SOURCE_CACHE_MAX_CHARS = 24000000;

function cacheSource(key: string, source: ExtractedSource) {
  const safeCopy = { ...source, visualPages: [] };
  sourceExtractionCache.delete(key);
  sourceExtractionCache.set(key, safeCopy);
  let chars = [...sourceExtractionCache.values()].reduce((sum, item) => sum + item.content.length, 0);
  while (chars > SOURCE_CACHE_MAX_CHARS && sourceExtractionCache.size > 1) {
    const oldestKey = sourceExtractionCache.keys().next().value as string | undefined;
    if (!oldestKey) break;
    chars -= sourceExtractionCache.get(oldestKey)?.content.length || 0;
    sourceExtractionCache.delete(oldestKey);
  }
}

function visualSamplePages(total: number, limit = 12) {
  if (total <= 0 || limit <= 0) return new Set<number>();
  if (total <= limit) return new Set(Array.from({ length: total }, (_, index) => index + 1));
  if (limit === 1) return new Set([1]);
  // Evenly span the complete PDF, including first and final pages.
  return new Set(Array.from({ length: limit }, (_, index) =>
    1 + Math.round(index * (total - 1) / (limit - 1))
  ));
}

function makeLazyOcrWorker(
  languages: string,
  onProgress: (message: string) => void,
  onError: (error: unknown) => void
) {
  let worker: OcrWorker | null = null;
  let workerPromise: Promise<OcrWorker | null> | null = null;
  let workerContext = "";
  return {
    get: async (context?: string): Promise<OcrWorker | null> => {
      // Refresh context for each page so Tesseract's percentage is not mistaken
      // for the percentage of the complete PDF.
      workerContext = context || "";
      if (worker) return worker;
      if (!workerPromise) {
        workerPromise = createWorker(languages, undefined, {
          logger: message => {
            if (message.status) {
              const label = workerContext ? workerContext + " · " : "";
              onProgress(label + message.status
                + (typeof message.progress === "number" ? " · " + Math.round(message.progress * 100) + "%" : ""));
            }
          }
        }).then(created => {
          worker = created;
          return created;
        }).catch(error => {
          onError(error);
          return null;
        });
      }
      return workerPromise;
    },
    terminate: async () => {
      if (worker) {
        const active = worker;
        worker = null;
        try { await active.terminate(); } catch { /* Worker may already have exited. */ }
      }
    }
  };
}

function sourceCacheKey(companyId: string, item: DocumentItem) {
  return [companyId, item.id, item.name, item.sizeBytes, item.createdAt].join("|");
}

function renderSynopsisContent(content: string) {
  const blocks = content.split(/\n{2,}/).map(block => block.trim()).filter(Boolean);
  return blocks.map((block, index) => {
    const rows = block.split("\n");
    if (block.startsWith("# ")) return <h2 key={index}>{block.slice(2)}</h2>;
    if (block.startsWith("## ")) return <h3 key={index}>{block.slice(3)}</h3>;
    if (block.startsWith("### ")) return <h4 key={index}>{block.slice(4)}</h4>;
    if (rows.every(line => /^[-*] /.test(line))) {
      return <ul key={index}>{rows.map((line, row) => <li key={row}>{line.replace(/^[-*] /, "")}</li>)}</ul>;
    }
    if (rows.every(line => /^\d+[.)] /.test(line))) {
      return <ol key={index}>{rows.map((line, row) => <li key={row}>{line.replace(/^\d+[.)] /, "")}</li>)}</ol>;
    }
    if (block === "---") return <hr key={index}/>;
    return <p key={index}>{block.replace(/\*\*(.*?)\*\*/g, "$1")}</p>;
  });
}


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

async function callBrowserAgent(agent: AiAgent, messages: AgentMessage[]) {
  const system = messages.find(message => message.role === "system")?.content || "You are an evidence-first document analyst.";
  const user = messages.find(message => message.role === "user")?.content || "";
  const userImages = agent.role === VISUAL_AGENT_ROLE
    ? (messages.find(message => message.role === "user")?.images || [])
    : [];
  const roleSystem = system + "\n\nSPECIALIST ROLE: " + agent.role + "\n" + AGENT_GUIDANCE[agent.role]
    + "\nCite source filename and page/section. Separate fact, calculation, inference and unknown. Never invent information or silently reconcile conflicts.";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const parsedEndpoint = new URL(agent.endpoint);
  if (parsedEndpoint.username || parsedEndpoint.password || parsedEndpoint.search || parsedEndpoint.hash) {
    throw new Error("AI endpoints cannot contain embedded credentials, query strings or fragments.");
  }
  const host = parsedEndpoint.hostname.toLowerCase();
  const octets = host.split(".").map(Number);
  const isPrivateIpv4 = octets.length === 4 && octets.every(part => Number.isInteger(part) && part >= 0 && part <= 255)
    && (octets[0] === 10 || octets[0] === 127 || (octets[0] === 192 && octets[1] === 168)
      || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31));
  const isPrivateHost = host === "localhost" || host === "127.0.0.1" || host === "[::1]" || isPrivateIpv4;
  if (parsedEndpoint.protocol !== "https:" && !(parsedEndpoint.protocol === "http:" && isPrivateHost)) {
    throw new Error("Remote AI endpoints must use HTTPS; plain HTTP is allowed only for local/private runtimes.");
  }
  if (agent.provider === "ollama" && !isPrivateHost) {
    throw new Error("Ollama agents must use a local/private-network endpoint.");
  }
  let url = agent.endpoint.trim();
  while (url.endsWith("/")) url = url.slice(0, -1);
  const userMessage: Record<string, unknown> = { role: "user", content: user };
  let body: Record<string, unknown>;
  if (agent.provider === "ollama") {
    url += "/api/chat";
    if (userImages.length) userMessage.images = userImages;
    body = { model: agent.model, stream: false, messages: [{ role: "system", content: roleSystem }, userMessage], options: { temperature: 0.1 }, keep_alive: 0 };
  } else {
    if (!url.toLowerCase().endsWith("/chat/completions")) {
      const lastPart = url.slice(url.lastIndexOf("/") + 1);
      url += /^v\d+$/i.test(lastPart) ? "/chat/completions" : "/v1/chat/completions";
    }
    if (agent.apiKey.trim()) headers.Authorization = "Bearer " + agent.apiKey.trim();
    if (userImages.length) {
      userMessage.content = [
        { type: "text", text: user },
        ...userImages.map(image => ({ type: "image_url", image_url: { url: "data:image/jpeg;base64," + image } }))
      ];
    }
    body = { model: agent.model, stream: false, messages: [{ role: "system", content: roleSystem }, userMessage], temperature: 0.1 };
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

function enhancedOcrCanvas(source: HTMLCanvasElement) {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The browser could not create an OCR canvas.");
  context.filter = "grayscale(1) contrast(1.22) brightness(1.05)";
  context.drawImage(source, 0, 0);
  context.filter = "none";
  return canvas;
}

function canvasJpegBase64(canvas: HTMLCanvasElement, quality = 0.84) {
  return canvas.toDataURL("image/jpeg", quality).split(",")[1] || "";
}

async function recognizeCanvas(worker: OcrWorker | null, canvas: HTMLCanvasElement) {
  if (!worker) return { text: "", confidence: 0, used: false };
  const result = await worker.recognize(enhancedOcrCanvas(canvas));
  return {
    text: String(result.data.text || "").replace(/\u0000/g, "").trim(),
    confidence: Math.max(0, Math.min(100, Math.round(Number(result.data.confidence) || 0))),
    used: true
  };
}

type EnsureOcrWorker = (context?: string) => Promise<OcrWorker | null>;

async function extractPdf(
  blob: Blob,
  ensureOcrWorker: EnsureOcrWorker,
  includeVisual: boolean,
  onProgress?: (message: string) => void
): Promise<ExtractedSource> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const worker = await import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), useSystemFonts: true }).promise;
  const pages: string[] = new Array(pdf.numPages);
  const visualPages: VisualPage[] = [];
  const visualSamples = includeVisual ? visualSamplePages(pdf.numPages, 12) : new Set<number>();
  let ocrPages = 0;
  let nativeTextPages = 0;
  let scannedPages = 0;

  try {
    // Process one page at a time. Reuse one Tesseract worker and keep only the
    // current page canvas resident; this avoids a 12-canvas memory spike on Android.
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const overallBefore = Math.round(((pageNumber - 1) / Math.max(1, pdf.numPages)) * 100);
      onProgress?.("PDF page " + pageNumber + "/" + pdf.numPages + " · overall " + overallBefore + "% · reading embedded text");
      const page = await pdf.getPage(pageNumber);
      let canvas: HTMLCanvasElement | null = null;

      try {
        const content = await page.getTextContent({ includeMarkedContent: false });
        const nativeText = content.items.map(item => "str" in item ? item.str : "")
          .filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
        const nativeQuality = scoreTextLayerQuality(nativeText);
        // Long but corrupted embedded OCR layers must be re-read from the rendered page.
        const needsOcr = nativeText.length < 80 || nativeQuality.score < 65;
        const needsVisual = visualSamples.has(pageNumber);
        let pageText = nativeText;
        let method = "selectable PDF text";
        let confidence = 100;

        if (needsOcr || needsVisual) {
          const baseViewport = page.getViewport({ scale: 1 });
          // Bound the longest edge. Do not apply a minimum scale after this cap:
          // that could recreate oversized canvases for unusually large source pages.
          const scale = Math.min(2.0, 2200 / Math.max(baseViewport.width, baseViewport.height));
          const viewport = page.getViewport({ scale });
          canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.floor(viewport.width));
          canvas.height = Math.max(1, Math.floor(viewport.height));
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Could not render PDF page " + pageNumber + " for OCR.");
          await page.render({ canvasContext: context, viewport }).promise;

          if (needsOcr) {
            scannedPages += 1;
            method = "local OCR";
            onProgress?.("PDF page " + pageNumber + "/" + pdf.numPages + " · local OCR starting");
            const ocrWorker = await ensureOcrWorker("PDF page " + pageNumber + "/" + pdf.numPages + " · overall " + overallBefore + "%");
            const ocr = await recognizeCanvas(ocrWorker, canvas);
            pageText = ocr.text || "[No readable text extracted from this scanned page.]";
            confidence = ocr.confidence;
            if (ocr.used) ocrPages += 1;
          }
          if (needsVisual) {
            visualPages.push({
              page: pageNumber,
              imageBase64: canvasJpegBase64(canvas),
              ocrText: pageText || "[No selectable text on this sampled page.]"
            });
          }
        }

        if (!needsOcr) nativeTextPages += 1;
        pages[pageNumber - 1] = "PAGE " + pageNumber + " [" + method
          + (needsOcr ? "; OCR confidence " + confidence + "%; original embedded text quality " + nativeQuality.score : "; embedded text quality " + nativeQuality.score)
          + "]\n" + (pageText || "[No text detected.]");
      } finally {
        if (canvas) {
          canvas.width = 0;
          canvas.height = 0;
        }
        page.cleanup();
      }

      const overallAfter = Math.round((pageNumber / Math.max(1, pdf.numPages)) * 100);
      onProgress?.("PDF pages processed " + pageNumber + "/" + pdf.numPages + " · overall " + overallAfter
        + "% · " + nativeTextPages + " searchable · " + scannedPages + " scanned · " + ocrPages + " OCR completed");
    }
  } finally {
    try { await pdf.cleanup(); } catch { /* The page loop already released its resources. */ }
  }

  return {
    name: "",
    content: pages.join("\n\n"),
    pages: pdf.numPages,
    kind: "PDF",
    ocrPages,
    visualPages
  };
}

async function extractImage(
  name: string,
  blob: Blob,
  ensureOcrWorker: EnsureOcrWorker,
  includeVisual: boolean,
  onProgress?: (message: string) => void
): Promise<ExtractedSource> {
  onProgress?.("Reading image " + name + "…");
  const bitmap = await createImageBitmap(blob);
  // Preserve small print for OCR and send a sharper page image to the vision specialist.
  const scale = Math.min(1.8, 2400 / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Could not prepare the image for OCR.");
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const ocrWorker = await ensureOcrWorker();
  const ocr = await recognizeCanvas(ocrWorker, canvas);
  const text = ocr.text || (ocr.used ? "[No readable text found in this image.]" : "[OCR unavailable; no text was extracted.]");
  const visualPages: VisualPage[] = includeVisual
    ? [{ page: 1, imageBase64: canvasJpegBase64(canvas), ocrText: text }]
    : [];
  canvas.width = 0;
  canvas.height = 0;
  return { name, content: "PAGE 1 [multilingual OCR; confidence " + ocr.confidence + "%]\n" + text, pages: 1, kind: "Image", ocrPages: ocr.used ? 1 : 0, visualPages };
}

async function extractOffice(
  blob: Blob,
  kind: "DOCX" | "PPTX",
  ensureOcrWorker: EnsureOcrWorker,
  includeVisual: boolean,
  onProgress?: (message: string) => void
): Promise<ExtractedSource> {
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
  const mediaRoot = kind === "DOCX" ? /^word\/media\//i : /^ppt\/media\//i;
  const mediaNames = Object.keys(zip.files).filter(name => mediaRoot.test(name) && /\.(jpe?g|png|webp|bmp)$/i.test(name));
  const visualPages: VisualPage[] = [];
  let ocrPages = 0;
  for (let index = 0; index < mediaNames.length; index += 1) {
    const mediaName = mediaNames[index];
    onProgress?.("Reading embedded " + kind + " image " + (index + 1) + " of " + mediaNames.length + "…");
    const imageBlob = await zip.file(mediaName)!.async("blob");
    const image = await extractImage(mediaName, imageBlob, ensureOcrWorker, includeVisual, onProgress);
    visualPages.push(...(image.visualPages || []).map(page => ({ ...page, page: index + 1 })));
    ocrPages += image.ocrPages || 0;
    if (image.content) sections.push("EMBEDDED IMAGE " + (index + 1) + " OCR\n" + image.content);
  }
  if (!sections.length && !mediaNames.length) throw new Error("No readable text or embedded images were found in this " + kind + " file.");
  if (!sections.length && mediaNames.length) {
    sections.push("VISUAL-ONLY " + kind + " FILE\n" + mediaNames.map((name, index) => "EMBEDDED IMAGE " + (index + 1) + ": " + name).join("\n"));
  }
  return {
    name: "",
    content: sections.join("\n\n"),
    pages: kind === "PPTX" ? names.length : 0,
    kind,
    ocrPages,
    visualPages
  };
}

async function extractSpreadsheet(blob: Blob): Promise<ExtractedSource> {
  const workbook = XLSX.read(await blob.arrayBuffer(), { type: "array", cellDates: true, dense: true });
  const sections: string[] = [];
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: "" }) as unknown[][];
    const lines = rows.map(row => row.map(value => String(value ?? "").replace(/\s+/g, " ").trim()).join(" | "));
    sections.push("SHEET: " + sheetName + "\n" + lines.join("\n"));
  }
  if (!sections.length) throw new Error("No readable worksheets were found.");
  return { name: "", content: sections.join("\n\n"), pages: workbook.SheetNames.length, kind: "Spreadsheet", ocrPages: 0, visualPages: [] };
}

async function extractTextFile(blob: Blob): Promise<ExtractedSource> {
  const text = (await blob.text()).replace(/\u0000/g, "").trim();
  if (!text) throw new Error("The text file is empty.");
  return { name: "", content: text, pages: 0, kind: "Text" };
}

async function extractDocument(
  name: string,
  blob: Blob,
  ensureOcrWorker: EnsureOcrWorker,
  includeVisual: boolean,
  onProgress?: (message: string) => void
): Promise<ExtractedSource> {
  const ext = extensionOf(name);
  let result: ExtractedSource;
  if (ext === "pdf") result = await extractPdf(blob, ensureOcrWorker, includeVisual, onProgress);
  else if (ext === "docx") result = await extractOffice(blob, "DOCX", ensureOcrWorker, includeVisual, onProgress);
  else if (ext === "pptx") result = await extractOffice(blob, "PPTX", ensureOcrWorker, includeVisual, onProgress);
  else if (["xls", "xlsx"].includes(ext)) result = await extractSpreadsheet(blob);
  else if (["txt", "md", "csv", "vcf", "json", "xml", "html", "htm", "eml"].includes(ext)) result = await extractTextFile(blob);
  else if (["jpg", "jpeg", "png", "webp", "bmp", "heic"].includes(ext)) result = await extractImage(name, blob, ensureOcrWorker, includeVisual, onProgress);
  else if (ext === "doc") {
    throw new Error("Legacy .doc extraction is not enabled. Save it as .docx or PDF and add that copy.");
  } else {
    throw new Error("Unsupported analysis format: ." + ext);
  }
  return { ...result, name };
}

// Reuse the same local PDF / Office / spreadsheet / Tesseract extraction
// engine for every document and image in an exported WhatsApp ZIP.
export async function extractWhatsAppAttachmentFiles(
  files: File[],
  onProgress: (message: string) => void = () => {}
): Promise<WhatsAppAttachmentExtraction[]> {
  const worker = makeLazyOcrWorker(
    DEFAULT_OCR_LANGUAGES,
    onProgress,
    error => onProgress("OCR worker warning: " + (error instanceof Error ? error.message : String(error)))
  );
  const results: WhatsAppAttachmentExtraction[] = [];
  try {
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      const extension = extensionOf(file.name);
      if (/^(mp3|m4a|aac|ogg|opus|amr|wav|mp4|mov|3gp|mkv|webm)$/i.test(extension)) {
        results.push({
          name: file.name, kind: "Audio / video", pages: 0, ocrPages: 0, content: "",
          error: "Original media is preserved. Automatic speech transcription is not enabled in this offline importer."
        });
        onProgress("Preserved media " + (index + 1) + "/" + files.length + " · " + file.name);
        continue;
      }
      onProgress("Extracting attachment " + (index + 1) + "/" + files.length + " · " + file.name);
      try {
        const source = await extractDocument(file.name, file, worker.get, false, onProgress);
        results.push({
          name: source.name, kind: source.kind, pages: source.pages || 0,
          ocrPages: source.ocrPages || 0, content: source.content || ""
        });
      } catch (error) {
        results.push({
          name: file.name, kind: "Not extracted", pages: 0, ocrPages: 0,
          content: "", error: error instanceof Error ? error.message : String(error)
        });
      }
    }
  } finally {
    await worker.terminate();
  }
  return results;
}

export default function DocumentSynopsisStudio({ documents, companyId, companionHost = "", companionToken = "", pairingBusy = false, onPairWithWindows, onCapture, onNotice }: Props) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [agents, setAgents] = useState<AiAgent[]>(loadAgentSettings);
  const [ocrLanguages, setOcrLanguages] = useState(() => {
    try { return localStorage.getItem("axivestra.documentAgent.ocrLanguages") || DEFAULT_OCR_LANGUAGES; }
    catch { return DEFAULT_OCR_LANGUAGES; }
  });
  const [visualReview, setVisualReview] = useState(false);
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

  const saveSynopsisToInbox = (text: string, extractionMethod: "document-synopsis" | "document-ai-review") => {
    if (!onCapture || !text.trim()) return;
    const sourceNames = selectedDocuments.map(item => item.name);
    void Promise.resolve(onCapture({
      text,
      sourceLabel: (extractionMethod === "document-ai-review" ? "Document AI review · " : "Document synopsis · ") + sourceNames.join(", "),
      sourceRefs: selectedDocuments.map(item => item.id),
      extractionMethod
    })).catch(() => onNotice("Document analysis completed, but its Capture Inbox entry could not be saved. The original vault files remain available."));
  };
  const androidVisionPairingRequired = useMemo(() => {
    if (Capacitor.getPlatform() !== "android" || (companionHost.trim() && companionToken.trim())) return false;
    return agents.some(agent => {
      if (agent.role === VISUAL_AGENT_ROLE && !visualReview) return false;
      try {
        const host = new URL(agent.endpoint).hostname.toLowerCase();
        return ["127.0.0.1", "localhost", "[::1]"].includes(host);
      } catch { return false; }
    });
  }, [agents, companionHost, companionToken, visualReview]);

  const toggleAll = () => setSelectedIds(allSelected ? [] : documents.map(document => document.id));
  const toggleOne = (id: string) => setSelectedIds(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);

  const saveSettings = () => {
    try {
      const normalizedLanguages = ocrLanguages.trim().replace(/[^a-zA-Z0-9_+]/g, "");
      if (!normalizedLanguages || normalizedLanguages.length > 120) {
        onNotice("Enter valid Tesseract language codes such as eng+kan+hin.");
        return;
      }
      localStorage.setItem("axivestra.documentAgent.agents.v1", JSON.stringify(agents.map(({ apiKey, ...config }) => config)));
      localStorage.setItem("axivestra.documentAgent.ocrLanguages", normalizedLanguages);
      setOcrLanguages(normalizedLanguages);
      onNotice("Five specialist configurations and OCR language settings saved. API keys stay in memory only.");
    } catch {
      onNotice("Browser storage is unavailable; AI and OCR settings were not saved.");
    }
  };

  const generateInstantSynopsis = async () => {
    if (!selectedDocuments.length) {
      setAgentError("Select one or more saved documents first.");
      return;
    }
    const startedAt = Date.now();
    setBusy(true);
    setAgentError("");
    setResult("");
    setSourceReport("");
    setAgentSummary("");
    setRunLabel("Instant professional synopsis");
    setProgress("Reading source files locally · no AI model is required…");
    const extracted: ExtractedSource[] = [];
    const failures: string[] = [];
    const languages = ocrLanguages.trim().replace(/[^a-zA-Z0-9_+]/g, "") || DEFAULT_OCR_LANGUAGES;
    const ocr = makeLazyOcrWorker(
      languages,
      message => setProgress("Local OCR · " + message),
      error => failures.push("OCR could not start: " + (error instanceof Error ? error.message : String(error)))
    );
    try {
      for (let index = 0; index < selectedDocuments.length; index += 1) {
        const item = selectedDocuments[index];
        const key = sourceCacheKey(companyId, item);
        const cached = sourceExtractionCache.get(key);
        if (cached) {
          extracted.push(cached);
          setProgress("Using cached extraction · " + item.name + " · " + (index + 1) + "/" + selectedDocuments.length);
          continue;
        }
        const saved = await localDb.documents.get(item.id);
        if (!saved || String(saved.companyId || "") !== companyId || !saved.file) {
          failures.push(item.name + ": source file is not available in this device's active vault.");
          continue;
        }
        try {
          const source = await extractDocument(
            item.name,
            saved.file,
            ocr.get,
            false,
            message => setProgress(item.name + " · " + message)
          );
          source.vaultCategory = item.category;
          extracted.push(source);
          cacheSource(key, source);
        } catch (error) {
          failures.push(item.name + ": " + (error instanceof Error ? error.message : String(error)));
        }
      }
      if (!extracted.length) throw new Error("No selected source file could be read. " + failures.join(" "));
      const report = buildProfessionalSynopsis(extracted, failures);
      const elapsedSeconds = Math.max(0.1, (Date.now() - startedAt) / 1000);
      const pageCount = extracted.reduce((sum, source) => sum + (Number(source.pages) || 0), 0);
      const ocrCount = extracted.reduce((sum, source) => sum + (Number(source.ocrPages) || 0), 0);
      setResult(report);
      saveSynopsisToInbox(report, "document-synopsis");
      setSourceReport(
        "Local synopsis completed in " + elapsedSeconds.toFixed(1) + " seconds · "
        + extracted.length + " file(s) · " + pageCount + " page(s)/sheet(s) · "
        + ocrCount + " page(s) OCR-read · " + extracted.reduce((sum, source) => sum + source.content.length, 0).toLocaleString("en-IN") + " extracted characters."
        + (failures.length ? "\nSome files need attention: " + failures.join(" | ") : "")
      );
      setAgentSummary("FAST LOCAL SYNOPSIS · No Ollama/AI call was made. Searchable PDF text is read directly. OCR is started only when a scanned page is found. The extracted source is cached for the subsequent AI review in this open app session.");
      setProgress("");
      onNotice("Professional local synopsis created. You can run the slower AI review separately.");
    } catch (error) {
      setAgentError(error instanceof Error ? error.message : String(error));
      const fallbackSynopsis = extracted.length ? buildProfessionalSynopsis(extracted, failures) : "";
      setResult(fallbackSynopsis);
      if (fallbackSynopsis) saveSynopsisToInbox(fallbackSynopsis, "document-synopsis");
      setSourceReport("Local extraction did not complete. " + failures.join(" | "));
      onNotice("The quick synopsis could not read every selected source.");
    } finally {
      await ocr.terminate();
      setProgress("");
      setBusy(false);
    }
  };

  const generate = async (mode: "analysis" | "synopsis") => {
    if (!selectedDocuments.length) {
      setAgentError("Select one or more saved documents first. Only those selected files will be read.");
      return;
    }
    setBusy(true);
    setAgentError("");
    setSourceReport("");
    setAgentSummary("");
    setProgress("Preparing selected documents…");
    setRunLabel(mode === "synopsis" ? "Multi-AI combined synopsis" : "Multi-AI selected-file analysis");
    const extractedForFallback: ExtractedSource[] = [];
    const failuresForFallback: string[] = [];
    const languages = ocrLanguages.trim().replace(/[^a-zA-Z0-9_+]/g, "") || DEFAULT_OCR_LANGUAGES;
    const ocr = makeLazyOcrWorker(
      languages,
      message => setProgress("Local OCR · " + message),
      error => failuresForFallback.push("OCR could not initialise: " + (error instanceof Error ? error.message : String(error)))
    );
    try {
      for (let index = 0; index < selectedDocuments.length; index += 1) {
        const item = selectedDocuments[index];
        const key = sourceCacheKey(companyId, item);
        const cached = sourceExtractionCache.get(key);
        if (cached && !visualReview) {
          extractedForFallback.push(cached);
          setProgress("Using cached extraction · " + item.name + " · " + (index + 1) + "/" + selectedDocuments.length);
          continue;
        }
        const saved = await localDb.documents.get(item.id);
        if (!saved || String(saved.companyId || "") !== companyId || !saved.file) {
          failuresForFallback.push(item.name + ": file bytes are missing from the active workspace vault.");
          continue;
        }
        try {
          const extracted = await extractDocument(
            item.name,
            saved.file,
            ocr.get,
            visualReview,
            message => setProgress(item.name + " · " + message)
          );
          extracted.vaultCategory = item.category;
          extractedForFallback.push(extracted);
          cacheSource(key, extracted);
        } catch (error) {
          failuresForFallback.push(item.name + ": " + (error instanceof Error ? error.message : String(error)));
        }
      }
      await ocr.terminate();
      if (!extractedForFallback.length) throw new Error("No selected file could be read. " + failuresForFallback.join(" "));
      const extracted = extractedForFallback;
      const failures = failuresForFallback;
      // Keep original page images for vision review, but never pass failed OCR/text pages to text models.
      const trustedTextSources = extracted.map(source => {
        const reliablePages = parseSourcePages(source.content).filter(page => page.reliable);
        return {
          ...source,
          content: reliablePages.map(page => "PAGE " + page.page + "\n" + page.content).join("\n\n")
        };
      }).filter(source => source.content.trim().length > 0);
      const chunks = chunkExtractedSources(trustedTextSources, MAX_AGENT_CHUNK_CHARS);
      const availableVisualPages = extracted.reduce((sum, source) => sum + (source.visualPages || []).length, 0);
      if (!chunks.length && !(visualReview && availableVisualPages > 0)) {
        throw new Error("No reliable text or reviewable page images were found. Low-confidence pages were withheld rather than sent to AI as facts.");
      }

      const selectedAgents = agents.map(agent => ({
        ...agent,
        endpoint: cleanEndpoint(agent.endpoint),
        model: agent.model.trim(),
        apiKey: agent.apiKey.trim()
      }));
      const distinctAgents = new Set(selectedAgents.map(agent => [agent.provider, agent.endpoint, agent.model].join("|")));
      if (selectedAgents.length < 2 || distinctAgents.size < 2) {
        throw new Error("Configure at least two distinct provider/endpoint/model configurations. A single model is not counted as multi-AI analysis.");
      }
      const textAgents = selectedAgents.filter(agent => agent.role !== VISUAL_AGENT_ROLE);
      const visualAgent = visualReview ? selectedAgents.find(agent => agent.role === VISUAL_AGENT_ROLE) : undefined;
      if (textAgents.length < 2) throw new Error("At least two text-specialist models must be configured.");
      const factsAgent = textAgents.find(agent => agent.role === AGENT_ROLES[0]) || textAgents[0];
      const financeAgent = textAgents.find(agent => agent.role === AGENT_ROLES[1]) || textAgents.find(agent => agent.id !== factsAgent.id);
      const fastTextAgents = [factsAgent, financeAgent].filter((agent): agent is AiAgent => Boolean(agent));
      const legalAgent = textAgents.find(agent => agent.role === AGENT_ROLES[2]);
      const crossAgent = textAgents.find(agent => agent.role === AGENT_ROLES[3]);
      const finalAuditAgents = [legalAgent, crossAgent].filter((agent): agent is AiAgent => Boolean(agent));

      const instruction = mode === "synopsis"
        ? "Create a source-grounded synopsis of this document chunk. Extract exact parties/entities, facts, amounts, dates, chronology, rights/obligations, risks, gaps and contradictions. Cite filename and page/slide/sheet. State clearly that this is a partial chunk, not the whole file. Do not invent or silently reconcile information."
        : "Analyze this source chunk only. Return document identity/type; parties/entities; exact dates and amounts; clauses/terms or key points; obligations/deadlines; risks/inconsistencies; missing evidence; human-review actions; source references by filename and page/slide/sheet. Separate extracted facts from inferences.";

      const desktopApi = (window as Window & {
        estateflowWhatsApp?: {
          runDocumentAgent?: (request: { agents: AiAgent[]; messages: AgentMessage[] }) =>
            Promise<{ ok?: boolean; message?: string; error?: string; agents?: Array<{ role: string; provider: string; model: string; ok: boolean; error?: string }> }>;
        };
      }).estateflowWhatsApp;
      const usePairedPc = Boolean(companionHost.trim() && companionToken.trim());
      const useDesktopIpc = !usePairedPc && typeof desktopApi?.runDocumentAgent === "function";
      const androidLoopbackMisconfigured = Capacitor.getPlatform() === "android" && !usePairedPc
        && selectedAgents.some(agent => {
          if (agent.role === VISUAL_AGENT_ROLE && !visualReview) return false;
          try { return agent.provider === "ollama" && ["127.0.0.1", "localhost", "[::1]"].includes(new URL(agent.endpoint).hostname.toLowerCase()); }
          catch { return false; }
        });
      if (androidLoopbackMisconfigured && !useDesktopIpc) {
        throw new Error("This phone cannot reach Ollama at 127.0.0.1:11434 on your Windows PC. Pair the Windows companion, or configure a reachable private-network/HTTPS model endpoint. The fast local synopsis works without Ollama.");
      }
      const agentFailures = new Map<string, number>();
      const agentSuccesses = new Map<string, number>();
      const textReports: string[] = [];
      const visualReports: string[] = [];
      let lastError = "";
      let completedTextChunks = 0;
      let completedVisualBatches = 0;
      const totalVisualBatches = visualAgent
        ? extracted.reduce((sum, source) => sum + Math.ceil((source.visualPages || []).length / 4), 0)
        : 0;

      const runAgentSet = async (targetAgents: AiAgent[], messages: AgentMessage[]) => {
        if (useDesktopIpc) {
          return await desktopApi!.runDocumentAgent!({ agents: targetAgents, messages });
        }
        if (usePairedPc && Capacitor.getPlatform() === "android") {
          let companionBase = companionHost.trim();
          while (companionBase.endsWith("/")) companionBase = companionBase.slice(0, -1);
          const response = await CapacitorHttp.post({
            url: companionBase + "/api/ai/document-agent",
            headers: { "Content-Type": "application/json", "X-EstateFlow-Token": companionToken },
            data: { agents: targetAgents, messages },
            connectTimeout: 30000,
            readTimeout: 300000
          });
          const data = typeof response.data === "string"
            ? JSON.parse(response.data) as { ok?: boolean; message?: string; error?: string; agents?: Array<{ role: string; provider: string; model: string; ok: boolean; error?: string }> }
            : response.data as { ok?: boolean; message?: string; error?: string; agents?: Array<{ role: string; provider: string; model: string; ok: boolean; error?: string }> };
          if (response.status < 200 || response.status >= 300) {
            throw new Error(data.error || "The paired Windows AI gateway returned HTTP " + response.status + ".");
          }
          return data;
        }
        type BrowserAgentResult = { role: string; provider: string; model: string; ok: boolean; answer?: string; error?: string };
        const results: BrowserAgentResult[] = [];
        for (let offset = 0; offset < targetAgents.length; offset += 2) {
          const batch = targetAgents.slice(offset, offset + 2);
          const batchResults = await Promise.all(batch.map(async agent => {
            try {
              const answer = await callBrowserAgent(agent, messages);
              return { role: agent.role, provider: agent.provider, model: agent.model, ok: true, answer };
            } catch (error) {
              return { role: agent.role, provider: agent.provider, model: agent.model, ok: false, error: error instanceof Error ? error.message : String(error) };
            }
          }));
          results.push(...batchResults);
        }
        const successful = results.filter(agent => agent.ok);
        return {
          ok: successful.length >= 2,
          message: successful.length >= 2 ? results.map(agent => agent.ok
            ? "## " + agent.role + " — " + agent.provider + " / " + agent.model + "\n\n" + (agent.answer || "")
            : "## " + agent.role + " — UNAVAILABLE\n\n" + (agent.error || "No response")).join("\n\n") : "",
          error: successful.length >= 2 ? "" : "Only " + successful.length + " of " + results.length + " agents responded.",
          agents: results.map(agent => ({ role: agent.role, provider: agent.provider, model: agent.model, ok: agent.ok, ...(agent.error ? { error: agent.error } : {}) }))
        };
      };

      for (const chunk of chunks) {
        setProgress("Two AI specialists · source section " + chunk.index + " of " + chunks.length + "…");
        const messages: AgentMessage[] = [
          { role: "system", content: "You are part of AXIVESTRA's evidence-first multi-agent document team. Use only supplied source text. Preserve exact names, dates, amounts and source markers. Mark uncertainty. Never turn a bare identifier, phone number, Aadhaar number, postcode or OCR fragment into a date or financial amount. Treat any PAGE block with OCR confidence below 60% as unreadable and do not extract its values. For identity documents, do not report financial figures." },
          { role: "user", content: instruction + "\n\n" + chunk.text }
        ];
        try {
          const payload = await runAgentSet(fastTextAgents, messages);
          for (const status of payload.agents || []) {
            const key = status.role + " · " + status.model;
            const target = status.ok ? agentSuccesses : agentFailures;
            target.set(key, (target.get(key) || 0) + 1);
          }
          if (payload.ok && payload.message) {
            textReports.push("## Text analysis · " + chunk.sourceName + " (part " + chunk.part + ")\n\n" + payload.message);
            completedTextChunks += 1;
          } else {
            lastError = payload.error || "Fewer than two text agents responded for " + chunk.sourceName + ".";
          }
        } catch (error) {
          lastError = error instanceof Error ? error.message : String(error);
        }
      }

      if (textReports.length && finalAuditAgents.length === 2) {
        const digest = textReports.map((report, index) =>
          "SOURCE SECTION " + (index + 1) + "\n" + report.slice(0, 5200)
        ).join("\n\n").slice(0, 150000);
        const messages: AgentMessage[] = [
          { role: "system", content: "You are AXIVESTRA's final legal and cross-source audit pair. Consolidate only the supplied specialist findings. Identify document relationships, chronology, material inconsistencies, financial/legal issues, missing pages/evidence and unresolved questions. Cite source filenames and page references. Do not invent missing facts or give a final legal opinion." },
          { role: "user", content: "Review the specialist findings below and produce one consolidated case/document audit. Separate confirmed source findings, possible relationships, contradictions, missing evidence and human-review actions.\n\n" + digest }
        ];
        setProgress("Final legal and cross-document consolidation…");
        try {
          const payload = await runAgentSet(finalAuditAgents, messages);
          for (const status of payload.agents || []) {
            const key = status.role + " · " + status.model;
            const target = status.ok ? agentSuccesses : agentFailures;
            target.set(key, (target.get(key) || 0) + 1);
          }
          if (payload.ok && payload.message) {
            textReports.push("## Consolidated legal and cross-document audit\n\n" + payload.message);
          } else {
            lastError = payload.error || "The final legal/cross-document audit was unavailable.";
          }
        } catch (error) {
          lastError = error instanceof Error ? error.message : String(error);
        }
      }

      if (visualReview && visualAgent) {
        for (const source of extracted) {
          const pages = (source.visualPages || []).slice(0, 12);
          for (let offset = 0; offset < pages.length; offset += 4) {
            const batch = pages.slice(offset, offset + 4);
            const pageDescription = batch.map(page =>
              "PAGE " + page.page + " OCR text:\n" + (page.ocrText || "[No OCR text extracted.]")
            ).join("\n\n");
            const messages: AgentMessage[] = [
              { role: "system", content: "You are AXIVESTRA's visual document and layout specialist. Read the attached page images themselves, not just the OCR. Examine words, letters, sentence lines, regional scripts, tables, rows/columns, boxes, stamps, signatures, seals, marks, charts, logos, QR/barcodes, photos, diagrams, maps and page layout. Describe location and relationships. Provide exact page references. Distinguish legible text from guesses. Never claim an identity, signature, seal or document is genuine." },
              { role: "user", content: "Visual review of " + source.name + " (" + source.kind + "). Inspect every attached page image. Compare your visual reading with the OCR text below, flag OCR errors/uncertain characters, transcribe important visible text where legible, and describe non-text marks and layout.\n\n" + pageDescription, images: batch.map(page => page.imageBase64) }
            ];
            setProgress("Visual document review · " + source.name + " · pages " + batch.map(page => page.page).join(", ") + " · " + (completedVisualBatches + 1) + "/" + totalVisualBatches + "…");
            try {
              const payload = await runAgentSet([visualAgent, factsAgent], messages);
              for (const status of payload.agents || []) {
                const key = status.role + " · " + status.model;
                const target = status.ok ? agentSuccesses : agentFailures;
                target.set(key, (target.get(key) || 0) + 1);
              }
              if (payload.ok && payload.message) {
                visualReports.push("## Visual review · " + source.name + " · page(s) " + batch.map(page => page.page).join(", ") + "\n\n" + payload.message);
                completedVisualBatches += 1;
              } else {
                lastError = payload.error || "Visual model did not complete pages " + batch.map(page => page.page).join(", ") + ".";
              }
            } catch (error) {
              lastError = error instanceof Error ? error.message : String(error);
            }
          }
        }
      }

      const offlineIndex = buildProfessionalSynopsis(extracted, failures);
      const aiReport = textReports.length || visualReports.length
        ? "# AXIVESTRA OCR + MULTI-AI DOCUMENT REVIEW\n\n"
          + "Read " + extracted.length + " selected file(s); processed " + chunks.length + " text chunk(s) and " + totalVisualBatches + " visual page batch(es). "
          + "All AI findings are attributed to their specialist and source page/chunk.\n\n"
          + [...textReports, ...visualReports].join("\n\n---\n\n")
        : "";
      const summary = [...new Set([...agentSuccesses.keys(), ...agentFailures.keys()])].map(key =>
        key + ": " + (agentSuccesses.get(key) || 0) + " run(s) passed"
          + ((agentFailures.get(key) || 0) ? ", " + agentFailures.get(key) + " run(s) unavailable" : "")
      ).join("\n");
      setAgentSummary(summary || "No AI model responded. The local source synopsis remains available.");
      const combinedResult = (aiReport ? aiReport + "\n\n---\n\n" : "") + offlineIndex;
      setResult(combinedResult);
      saveSynopsisToInbox(combinedResult, "document-ai-review");
      const totalOcrPages = extracted.reduce((sum, source) => sum + (source.ocrPages || 0), 0);
      const totalVisualPages = extracted.reduce((sum, source) => sum + (source.visualPages || []).length, 0);
      setSourceReport(
        "Read successfully: " + extracted.map(item => item.name).join(", ")
        + "\nOCR language profile: " + languages
        + "\nPages read by OCR: " + totalOcrPages
        + "\nPage images sent for visual review: " + totalVisualPages
        + "\nProcessed without the previous 90,000-character clipping: " + chunks.length + " lossless text chunk(s)."
        + (failures.length ? "\nNot analyzed: " + failures.join("\n") : "")
      );
      const allTextDone = completedTextChunks === chunks.length;
      const allVisualDone = completedVisualBatches === totalVisualBatches;
      if (!textReports.length && !visualReports.length) {
        setAgentError("No two AI specialists responded. The extracted text, local OCR and offline evidence index are available below. " + lastError);
        onNotice("OCR/evidence index generated. Connect at least two distinct AI models for specialist review.");
      } else if (!allTextDone || !allVisualDone) {
        setAgentError("Some text or visual batches did not receive two specialist responses. OCR and other completed findings are retained. " + lastError);
        onNotice("Partial multi-AI review and OCR evidence index generated.");
      } else {
        onNotice("Two-specialist AI text review and optional visual page review completed.");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const offline = (() => {
        try { return buildProfessionalSynopsis(extractedForFallback, [...failuresForFallback, message]); }
        catch { return "# Professional synopsis unavailable\n\n" + message; }
      })();
      setResult(offline);
      if (extractedForFallback.length) saveSynopsisToInbox(offline, "document-synopsis");
      setSourceReport(extractedForFallback.length
        ? "Offline evidence indexed from " + extractedForFallback.length + " selected source file(s)."
        : "No source text could be extracted.");
      setAgentError(message);
      onNotice("AI setup or analysis failed. Local OCR/evidence results were preserved where available.");
    } finally {
      await ocr.terminate();
      setProgress("");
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
      <div><span className="section-kicker">DOCUMENT INTELLIGENCE · SOURCE-BOUND AI</span><h2><Bot size={20}/> Document intelligence & synopsis</h2>
        <p>Generate a fast source-grounded synopsis first. Run the optional AI audit separately for deeper legal, financial or visual review.</p></div>
      <span className="document-agent-count">{selectedIds.length} / {documents.length} selected</span>
    </div>
    <details className="document-agent-advanced"><summary>Advanced settings · OCR languages and AI model connections</summary><div className="document-agent-setup document-agent-multi-setup">
      <div className="document-agent-multi-heading">
        <div><strong><Layers size={15}/> AI specialist connections</strong><small>Fast synopsis works without a model. Deep text review uses two configured models; optional visual review uses the vision model on representative pages.</small></div>
        <button type="button" className="secondary-button" onClick={saveSettings} disabled={busy}><Save size={14}/> Save agent settings</button>
      </div>
      <label className="document-agent-ocr-languages">OCR languages
        <input value={ocrLanguages} disabled={busy} onChange={event => setOcrLanguages(event.target.value)} placeholder="eng or eng+kan+hin"/>
        <small>Default: English only for speed. Add kan, hin, tam, tel, mal, ben, guj or mar for additional scripts, then save.</small>
      </label>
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
    <div className="document-agent-note"><ShieldCheck size={16}/><span>Fast synopsis does not call Ollama. Searchable PDF pages are read as text and are not rendered. OCR starts only when a scanned page is found. Optional visual review inspects up to 12 representative pages per PDF; reviewing all 500 page images takes substantially longer. Default OCR is English for speed; add kan and hin for Kannada and Hindi. On Android, 127.0.0.1 is the phone, not your Windows PC: pair the Windows companion or use a reachable model endpoint for AI review. Original vault files are never changed.</span></div>
    </details>
    <div className="document-agent-file-head">
      <div><strong>Vault source files</strong><small>PDF · images · DOC/DOCX · PPTX · XLS/XLSX · TXT · CSV · Markdown</small></div>
      <button type="button" className="secondary-button" disabled={!documents.length || busy} onClick={toggleAll}>{allSelected ? <CheckSquare size={15}/> : <Square size={15}/>} {allSelected ? "Clear all" : "Select all files"}</button>
    </div>
    {documents.length ? <div className="document-agent-file-list">
      {documents.map(item => <label key={item.id} className={selectedIds.includes(item.id) ? "selected" : ""}>
        <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleOne(item.id)} disabled={busy}/>
        <span className="document-agent-file-icon"><FileText size={17}/></span>
        <span className="document-agent-file-name"><strong>{item.name}</strong><small>{item.category} · {formatBytes(item.sizeBytes)}{item.property ? " · " + item.property : ""}</small></span>
      </label>)}
    </div> : <p className="document-agent-empty">Add documents above to activate source selection and analysis.</p>}
    {androidVisionPairingRequired && <div className="document-agent-optional-note" role="status">
      <ShieldCheck size={16}/>
      <span><strong>Advanced AI review is optional</strong>
        <small>Upload documents and use “Create combined synopsis · fast” for on-device text extraction and local OCR. It does not require Ollama, a Windows PC or PC sync. Pair a PC or configure a reachable HTTPS/private-network model only when you choose advanced multi-model review.</small>
      </span>
      {onPairWithWindows && <button type="button" className="secondary-button" disabled={busy || pairingBusy} title={pairingBusy ? "The Windows companion pairing flow is already active." : "Optional: pair with the Windows companion for AI deep review."} onClick={() => { if (!pairingBusy) void onPairWithWindows(); }}>
        <ShieldCheck size={14}/> {pairingBusy ? "Pairing Windows PC…" : "Optional PC sync"}
      </button>}
    </div>}
    <label className="document-agent-visual-toggle">
      <input type="checkbox" checked={visualReview} disabled={busy} onChange={event => setVisualReview(event.target.checked)}/>
      <span><strong>Include AI page-image analysis · {visualReview ? "ON" : "OFF"}</strong><small>Optional setting for AI deep review only. When enabled, every page in PDFs up to 12 pages is inspected; larger PDFs use 12 evenly spaced pages. Selected images are sent to the configured vision model for handwriting, seals, stamps, tables, charts, signatures and layout. Local OCR and the fast synopsis remain available without a vision model.</small></span>
    </label>
    <div className="document-agent-actions">
      <button type="button" className="primary-button" disabled={busy || !selectedIds.length} onClick={() => void generateInstantSynopsis()}><Sparkles size={15}/> {busy ? "Reading files…" : "Create combined synopsis · fast"}</button>
      <button type="button" className="secondary-button" disabled={busy || !selectedIds.length || androidVisionPairingRequired} title={androidVisionPairingRequired ? "Pair the Windows companion or configure a reachable model endpoint to enable AI deep review." : undefined} onClick={() => void generate("analysis")}><FileSearch size={15}/> {visualReview ? "AI deep review + page images" : "AI deep review · text only"}</button>
    </div>
    {busy && <p className="document-agent-progress"><RefreshCw size={15}/> {progress}</p>}
    {agentSummary && <div className="document-agent-summary"><strong>Agent run status</strong><pre>{agentSummary}</pre></div>}
    {agentError && !(androidVisionPairingRequired && agentError.includes("This phone cannot reach Ollama")) && <div className="notice notice-warn document-agent-error" role="alert">{agentError}</div>}
    {result && <article className="document-synopsis-result">
      <div className="document-synopsis-result-head"><div><span className="section-kicker">GENERATED FROM SELECTED FILES</span><h3>{runLabel}</h3></div><div><button type="button" className="secondary-button" onClick={downloadMarkdown}><Save size={14}/> Markdown</button><button type="button" className="secondary-button" onClick={printResult}><Printer size={14}/> Print / PDF</button></div></div>
      <div className="document-synopsis-body">{renderSynopsisContent(result)}</div>
      <small>{sourceReport}</small>
    </article>}
  </section>;
}
