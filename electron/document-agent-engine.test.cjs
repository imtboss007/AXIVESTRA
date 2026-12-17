"use strict";
const assert = require("node:assert/strict");
const { runMultiAgentDocumentAnalysis, ensureOllamaModel } = require("./document-agent-engine.cjs");

const agents = [
  { id: "facts", role: "Document identity & fact extraction", provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "qwen2.5:7b" },
  { id: "finance", role: "Financial & numerical audit", provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "deepseek-r1:8b" },
  { id: "legal", role: "Legal & obligation review", provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "llama3.1:8b" },
  { id: "cross", role: "Cross-document contradiction audit", provider: "ollama", endpoint: "http://127.0.0.1:11434", model: "mistral-nemo:12b" }
];
const messages = [
  { role: "system", content: "Evidence-first source-bound document analysis." },
  { role: "user", content: "Analyze this source: Sale deed dated 31/12/2024, consideration Rs. 4,34,00,000." }
];
function response(content, status = 200) {
  return { ok: status >= 200 && status < 300, status, text: async () => content, json: async () => JSON.parse(content) };
}

(async () => {
  const originalFetch = global.fetch;
  try {
    const requested = [];
    global.fetch = async (url, options = {}) => {
      if (String(url).endsWith("/api/tags")) {
        return response(JSON.stringify({ models: agents.map(agent => ({ name: agent.model })) }));
      }
      const body = JSON.parse(options.body);
      requested.push({ url, body });
      return response(JSON.stringify({ message: { content: "Independent source review from " + body.model } }));
    };
    const completed = await runMultiAgentDocumentAnalysis({ agents, messages });
    assert.equal(completed.ok, true);
    assert.equal(completed.successfulAgents, 4);
    assert.equal(completed.agents.length, 4);
    assert.equal(requested.length, 4);
    assert.match(requested[0].body.messages[0].content, /SPECIALIST ROLE/);
    assert.match(completed.message, /Financial & numerical audit/);
    assert.match(completed.message, /Cross-document contradiction audit/);

    const visionAgent = {
      id: "visual",
      role: "Visual document & layout analysis",
      provider: "ollama",
      endpoint: "http://127.0.0.1:11434",
      model: "qwen2.5vl:3b"
    };
    const visionMessages = [
      { role: "system", content: "Inspect the scanned page image." },
      { role: "user", content: "Review page 1. OCR text: GOVERNMENT OF INDIA.", images: ["ZmFrZS1qcGVnLWJhc2U2NA=="] }
    ];
    const imageRequests = [];
    global.fetch = async (url, options = {}) => {
      if (String(url).endsWith("/api/tags")) {
        return response(JSON.stringify({ models: [{ name: visionAgent.model }, { name: agents[0].model }] }));
      }
      const body = JSON.parse(options.body);
      imageRequests.push({ model: body.model, messages: body.messages });
      return response(JSON.stringify({ message: { content: "Image reviewed by " + body.model } }));
    };
    const visualRun = await runMultiAgentDocumentAnalysis({ agents: [visionAgent, agents[0]], messages: visionMessages });
    assert.equal(visualRun.ok, true);
    const visualRequest = imageRequests.find(item => item.model === visionAgent.model);
    const textRequest = imageRequests.find(item => item.model === agents[0].model);
    assert.deepEqual(visualRequest.messages[1].images, visionMessages[1].images, "Ollama vision agent must receive page image bytes.");
    assert.equal(textRequest.messages[1].images, undefined, "Text-only agent must not receive image bytes.");

    await assert.rejects(
      runMultiAgentDocumentAnalysis({
        agents: [visionAgent, agents[0]],
        messages: [{ role: "system", content: "system" }, { role: "user", content: "oversized", images: ["A".repeat(6 * 1024 * 1024 + 1)] }]
      }),
      /invalid, oversized or misplaced image/
    );

    let call = 0;
    global.fetch = async (url, options = {}) => {
      if (String(url).endsWith("/api/tags")) return response(JSON.stringify({ models: agents.map(agent => ({ name: agent.model })) }));
      call += 1;
      if (call === 2) throw new Error("model unavailable");
      return response(JSON.stringify({ message: { content: "review " + call } }));
    };
    const partial = await runMultiAgentDocumentAnalysis({ agents, messages });
    assert.equal(partial.ok, true, "Two or more responding models must still return an attributable report.");
    assert.equal(partial.successfulAgents, 3);
    assert.equal(partial.agents.filter(agent => !agent.ok).length, 1);

    call = 0;
    global.fetch = async (url) => {
      if (String(url).endsWith("/api/tags")) return response(JSON.stringify({ models: agents.map(agent => ({ name: agent.model })) }));
      call += 1;
      return call === 1
        ? response(JSON.stringify({ message: { content: "single result" } }))
        : response("unavailable", 503);
    };
    const single = await runMultiAgentDocumentAnalysis({ agents, messages });
    assert.equal(single.ok, false, "A single responding model must not be labelled multi-AI.");
    assert.equal(single.successfulAgents, 1);
    assert.match(single.error, /at least two independent model configurations/);

    await assert.rejects(
      runMultiAgentDocumentAnalysis({
        agents: [agents[0], { ...agents[0], id: "duplicate", role: "Financial & numerical audit" }],
        messages
      }),
      /at least two distinct/
    );
    await assert.rejects(
      runMultiAgentDocumentAnalysis({
        agents: [agents[0], { ...agents[1], endpoint: "http://example.com/v1" }, ...agents.slice(2)],
        messages
      }),
      /must use HTTPS/
    );
    global.fetch = async () => response(JSON.stringify({ models: [{ name: "qwen2.5:7b" }] }));
    await assert.rejects(ensureOllamaModel(agents[1]), /Model deepseek-r1:8b is not installed.*ollama pull deepseek-r1:8b/);

    console.log("Multi-agent document engine (text specialists, vision images, partial failures, distinct-model gate and endpoint safety): PASS");
  } finally {
    global.fetch = originalFetch;
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
