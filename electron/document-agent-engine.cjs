"use strict";

const { spawn } = require("node:child_process");

const MAX_AGENTS = 5;
const MAX_IMAGES_PER_REQUEST = 4;
const MAX_IMAGE_BASE64_CHARS = 6 * 1024 * 1024;
const MAX_TOTAL_IMAGE_BASE64_CHARS = 14 * 1024 * 1024;
const VISUAL_AGENT_ROLE = "Visual document & layout analysis";
const MAX_MESSAGE_CHARS = 180000;
const MAX_AGENT_OUTPUT_CHARS = 24000;
const AGENT_ROLES = new Set([
  "Document identity & fact extraction",
  "Financial & numerical audit",
  "Legal & obligation review",
  "Cross-document contradiction audit",
  VISUAL_AGENT_ROLE
]);

function isPrivateIpv4(hostname) {
  const parts = String(hostname || "").split(".").map(Number);
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return parts[0] === 10 || parts[0] === 127
    || (parts[0] === 192 && parts[1] === 168)
    || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31);
}

function validateEndpoint(raw, provider) {
  const endpoint = String(raw || "").trim().replace(/\/+$/, "");
  let parsed;
  try { parsed = new URL(endpoint); } catch (_) { throw new Error("Each AI agent needs a valid endpoint URL."); }
  if (!["http:", "https:"].includes(parsed.protocol)
    || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error("AI endpoints must use HTTP(S), without embedded credentials, query strings or fragments.");
  }
  const host = parsed.hostname.toLowerCase();
  const localHost = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(host) || isPrivateIpv4(host);
  if (parsed.protocol === "http:" && !localHost) {
    throw new Error("Remote AI endpoints must use HTTPS. Plain HTTP is allowed only for local/private-network runtimes.");
  }
  if (provider === "ollama" && !localHost) {
    throw new Error("Ollama agents must use a local or private-network Ollama endpoint.");
  }
  return endpoint;
}

function normalizeAgent(agent, index) {
  const provider = String(agent && agent.provider || "ollama").trim();
  if (!["ollama", "openai-compatible"].includes(provider)) {
    throw new Error("Agent " + (index + 1) + " has an unsupported provider.");
  }
  const role = String(agent && agent.role || "").trim();
  if (!AGENT_ROLES.has(role)) throw new Error("Agent " + (index + 1) + " has an unknown specialist role.");
  const model = String(agent && agent.model || "").trim();
  if (!/^[a-zA-Z0-9._:/-]{1,160}$/.test(model)) {
    throw new Error("Enter a valid model name for " + role + ".");
  }
  const endpoint = validateEndpoint(agent && agent.endpoint, provider);
  const apiKey = String(agent && agent.apiKey || "").trim();
  if (apiKey.length > 4096) throw new Error("An AI API key is too long.");
  if (provider === "openai-compatible" && !apiKey && !["localhost", "127.0.0.1", "[::1]", "::1"].includes(new URL(endpoint).hostname.toLowerCase())
    && !isPrivateIpv4(new URL(endpoint).hostname)) {
    throw new Error("Enter the API key for the remote OpenAI-compatible agent. Keys are used for this request only.");
  }
  return { id: String(agent.id || "agent-" + (index + 1)).slice(0, 60), role, provider, endpoint, model, apiKey };
}

let localOllamaStart = null;

async function readOllamaTags(endpoint, timeoutMs = 1800) {
  const response = await fetch(endpoint + "/api/tags", { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error("Ollama model-list request returned HTTP " + response.status + ".");
  const result = await response.json();
  return Array.isArray(result && result.models) ? result.models : [];
}

function startLocalOllama() {
  if (localOllamaStart) return localOllamaStart;
  localOllamaStart = new Promise((resolve, reject) => {
    let child;
    try {
      child = spawn("ollama", ["serve"], { detached: true, stdio: "ignore", windowsHide: true });
    } catch (error) {
      reject(error);
      return;
    }
    child.once("error", error => reject(new Error("Ollama is not installed or could not be started from PATH. Install Ollama for Windows, then reopen AXIVESTRA. " + (error && error.message || error))));
    child.once("spawn", () => {
      child.unref();
      resolve();
    });
  }).finally(() => { localOllamaStart = null; });
  return localOllamaStart;
}

async function ensureOllamaModel(agent) {
  const parsed = new URL(agent.endpoint);
  const host = parsed.hostname.toLowerCase();
  const loopback = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(host);
  let models;
  try {
    models = await readOllamaTags(agent.endpoint);
  } catch (initialError) {
    if (!loopback) {
      throw new Error("Cannot reach the configured Ollama endpoint " + agent.endpoint + ". Check that Ollama is running and reachable from this device. " + (initialError && initialError.message || initialError));
    }
    try {
      await startLocalOllama();
    } catch (startError) {
      throw new Error("AXIVESTRA could not start Ollama automatically. " + (startError && startError.message || startError));
    }
    let lastError = initialError;
    for (let attempt = 0; attempt < 24; attempt += 1) {
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        models = await readOllamaTags(agent.endpoint, 2200);
        lastError = null;
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (lastError) {
      throw new Error("Ollama was launched but did not become ready at " + agent.endpoint + ". Start the Ollama desktop app and retry. " + (lastError.message || lastError));
    }
  }
  const wanted = agent.model.toLowerCase();
  const installed = models.some(item => {
    const name = String(item && (item.name || item.model) || "").toLowerCase();
    return name === wanted || name.replace(/:latest$/, "") === wanted || wanted.replace(/:latest$/, "") === name;
  });
  if (!installed) {
    throw new Error("Model " + agent.model + " is not installed in Ollama. Open PowerShell and run: ollama pull " + agent.model);
  }
}

function makeMessages(baseMessages, role) {
  const system = baseMessages.find(message => message.role === "system");
  const user = baseMessages.find(message => message.role === "user");
  const roleInstructions = {
    "Document identity & fact extraction": "Extract document identity, parties, entities, identifiers, exact dates, document references and source locations. Do not infer a party's role unless the document states it.",
    "Financial & numerical audit": "Audit every monetary amount, currency, tax, interest, payment, calculation, balance and financial date. Preserve units and distinguish stated amounts from calculated amounts. Show arithmetic only when the inputs are present.",
    "Legal & obligation review": "Identify clauses, representations, warranties, obligations, rights, deadlines, conditions, signatures, registrations and procedural/legal references. Do not give a final legal opinion; identify issues for qualified human review.",
    "Cross-document contradiction audit": "Compare the supplied source files for conflicting names, dates, amounts, account/property identifiers, document versions, missing pages, duplicate records and unsupported assertions. Quote both source references when sources disagree.",
    [VISUAL_AGENT_ROLE]: "Inspect attached page images as well as OCR text. Identify document type, layout, columns, tables, logos, seals, stamps, signatures, handwriting, checkboxes, QR/barcodes, diagrams, charts, maps, photographs, visible alterations, page orientation and multi-language scripts. Transcribe visible words only when legible, preserve page numbers, describe shapes and spatial relationships, and label uncertain readings. Do not authenticate identity, signatures, seals or document genuineness."
  };
  return [
    {
      role: "system",
      content: String(system && system.content || "You are an evidence-first document analyst.")
        + "\n\nSPECIALIST ROLE: " + role + "\n" + roleInstructions[role]
        + "\n\nEvidence rules: cite source filename and page/section wherever available; distinguish verbatim facts, calculations, inference and unknowns; never invent missing information; do not silently reconcile conflicts; preserve exact amounts and dates."
    },
    {
      role: "user",
      content: String(user && user.content || ""),
      ...(role === VISUAL_AGENT_ROLE && Array.isArray(user && user.images) && user.images.length
        ? { images: user.images }
        : {})
    }
  ];
}

async function callAgent(agent, messages) {
  if (agent.provider === "ollama") await ensureOllamaModel(agent);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5 * 60 * 1000);
  try {
    let url;
    let body;
    const headers = { "Content-Type": "application/json" };
    if (agent.provider === "ollama") {
      url = agent.endpoint + "/api/chat";
      body = { model: agent.model, stream: false, messages, options: { temperature: 0.1 }, keep_alive: 0 };
    } else {
      url = /\/chat\/completions$/i.test(agent.endpoint)
        ? agent.endpoint
        : agent.endpoint.replace(/\/+$/, "") + (/\/v\d+$/i.test(agent.endpoint) ? "/chat/completions" : "/v1/chat/completions");
      if (agent.apiKey) headers.Authorization = "Bearer " + agent.apiKey;
      const compatibleMessages = messages.map(message => {
        if (!Array.isArray(message.images) || !message.images.length) return message;
        return {
          role: message.role,
          content: [
            { type: "text", text: message.content },
            ...message.images.map(image => ({ type: "image_url", image_url: { url: "data:image/jpeg;base64," + image } }))
          ]
        };
      });
      body = { model: agent.model, stream: false, messages: compatibleMessages, temperature: 0.1 };
    }
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      throw new Error("HTTP " + response.status + (detail ? ": " + detail : ""));
    }
    const result = await response.json();
    const answer = agent.provider === "ollama"
      ? result && result.message && result.message.content
      : result && result.choices && result.choices[0] && result.choices[0].message && result.choices[0].message.content;
    const text = String(answer || "").trim();
    if (!text) throw new Error("The model returned an empty answer.");
    return text.slice(0, MAX_AGENT_OUTPUT_CHARS);
  } finally {
    clearTimeout(timer);
  }
}

async function runMultiAgentDocumentAnalysis(payload) {
  const rawAgents = Array.isArray(payload && payload.agents) ? payload.agents : [];
  if (rawAgents.length < 2 || rawAgents.length > MAX_AGENTS) {
    throw new Error("Configure between two and five AI specialist agents. A single model is not presented as multi-AI analysis.");
  }
  const agents = rawAgents.map(normalizeAgent);
  const distinct = new Set(agents.map(agent => [agent.provider, agent.endpoint, agent.model].join("|")));
  if (distinct.size < 2) {
    throw new Error("Multi-AI analysis requires at least two distinct provider/endpoint/model configurations.");
  }
  const rawMessages = Array.isArray(payload && payload.messages) ? payload.messages : [];
  if (rawMessages.length < 2 || rawMessages.length > 4) throw new Error("The document-analysis request must contain system and user instructions.");
  const messages = rawMessages.map(message => {
    const role = String(message && message.role || "");
    const content = String(message && message.content || "");
    const images = Array.isArray(message && message.images) ? message.images : [];
    const imageChars = images.reduce((sum, image) => sum + String(image || "").length, 0);
    if (!["system", "user", "assistant"].includes(role) || !content || content.length > MAX_MESSAGE_CHARS
      || images.length > MAX_IMAGES_PER_REQUEST
      || images.some(image => typeof image !== "string" || !/^[A-Za-z0-9+/=]+$/.test(image) || image.length > MAX_IMAGE_BASE64_CHARS)
      || imageChars > MAX_TOTAL_IMAGE_BASE64_CHARS || (images.length && role !== "user")) {
      throw new Error("The document-analysis request contains an invalid, oversized or misplaced image/message payload.");
    }
    return { role, content, ...(images.length ? { images } : {}) };
  });
  const results = [];
  // Two specialist agents at a time limits peak RAM/VRAM use for local model servers.
  for (let offset = 0; offset < agents.length; offset += 2) {
    const batch = agents.slice(offset, offset + 2);
    const batchResults = await Promise.all(batch.map(async agent => {
      try {
        const answer = await callAgent(agent, makeMessages(messages, agent.role));
        return { id: agent.id, role: agent.role, provider: agent.provider, model: agent.model, ok: true, answer };
      } catch (error) {
        return {
          id: agent.id, role: agent.role, provider: agent.provider, model: agent.model,
          ok: false, error: error instanceof Error ? error.message : String(error)
        };
      }
    }));
    results.push(...batchResults);
  }
  const successful = results.filter(result => result.ok);
  const report = [
    "# AXIVESTRA multi-agent document analysis",
    "",
    "Successful specialist agents: " + successful.length + " of " + results.length + ".",
    "Each specialist used its own configured provider, endpoint and model. Findings remain attributable to the specialist that produced them.",
    "",
    ...results.map(result => result.ok
      ? "## " + result.role + " — " + result.provider + " / " + result.model + "\n\n" + result.answer
      : "## " + result.role + " — UNAVAILABLE\n\n" + result.provider + " / " + result.model + ": " + result.error)
  ].join("\n");
  return {
    ok: successful.length >= 2,
    message: successful.length >= 2 ? report : "",
    error: successful.length >= 2 ? "" : "Only " + successful.length + " of " + results.length + " AI agents responded. Multi-AI analysis requires at least two independent model configurations. An offline evidence index can still be generated.",
    agents: results.map(({ answer, ...status }) => ({ ...status, ...(answer ? { characters: answer.length } : {}) })),
    successfulAgents: successful.length,
    totalAgents: results.length,
    report
  };
}

module.exports = { runMultiAgentDocumentAnalysis, validateEndpoint, AGENT_ROLES, ensureOllamaModel };
