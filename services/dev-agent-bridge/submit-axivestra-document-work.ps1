$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$tokenPath = Join-Path $root "secrets/dev_bridge_token"
if (-not (Test-Path $tokenPath)) {
  throw "Bridge token not found. Run .\bootstrap.ps1 first."
}

$token = (Get-Content $tokenPath -Raw).Trim()
if ($token.Length -lt 32) {
  throw "Bridge token is invalid. Re-run .\bootstrap.ps1."
}

$headers = @{ Authorization = "Bearer $token" }
$body = @{
  tasks = @(
    @{
      repository = "imtboss007/AXIVESTRA"
      base_branch = "main"
      role = "backend"
      title = "WhatsApp selected-chat document retrieval"
      objective = "Inspect the exact installed Baileys version and current AXIVESTRA WhatsApp Hub. Implement user-initiated listing of available direct chats and participating groups, paginated message history when WhatsApp provides it, and selected PDF/document media retrieval. Define and implement a stable API contract: GET /api/chats, GET /api/chats/{jid}/messages?cursor=&limit=, and POST /api/chats/selected-attachments. Preserve account ownership, bridge-token authentication, allow-list safeguards, size/MIME limits, deduplication and audit metadata. Do not enable background group ingestion or scrape chats without an explicit user selection. Document WhatsApp history-sync limitations honestly. Add unit and integration-contract tests. Do not edit the React UI."
      scope = @("services/estateflow-whatsapp-hub/src", "services/estateflow-whatsapp-hub/tests", "services/estateflow-whatsapp-hub/README.md")
    },
    @{
      repository = "imtboss007/AXIVESTRA"
      base_branch = "main"
      role = "frontend"
      title = "WhatsApp chat and group PDF picker"
      objective = "Inspect AXIVESTRA DocumentAgentPanel and WhatsApp connection/address-book components. Build a responsive in-app browser for direct WhatsApp chats and groups using the agreed API contract: GET /api/chats, GET /api/chats/{jid}/messages?cursor=&limit=, POST /api/chats/selected-attachments. Let the user choose one or multiple chats/groups, select multiple PDF/document attachments, review file names/sizes/source chat, select the AXIVESTRA destination module and optional folder/name, then import for AI classification. Preserve the existing local upload and manual approval flow. Never auto-import all group messages. Include empty/loading/error states and mobile acceptance tests. Do not edit WhatsApp Hub backend."
      scope = @("src/DocumentAgentPanel.tsx", "src/WhatsAppScheduler.tsx", "src/styles.css", "tests/browser")
    },
    @{
      repository = "imtboss007/AXIVESTRA"
      base_branch = "main"
      role = "backend"
      title = "Document synopsis generation and exports"
      objective = "Inspect the existing document agent service and the current Document Vault/index data structures. Implement an evidence-linked synopsis API that accepts an explicit list of selected document IDs and returns a structured professional synopsis with source document references, extracted facts, dates, parties, amounts, missing-data warnings and a chronology where supported. Add local-only export endpoints for PDF, DOCX and PPTX using open-source libraries such as ReportLab, python-docx and python-pptx. Preserve source citations/page references and clearly mark unknown values; never invent missing facts. Add unit tests. Do not edit React UI."
      scope = @("services/axivestra-document-agent")
    },
    @{
      repository = "imtboss007/AXIVESTRA"
      base_branch = "main"
      role = "frontend"
      title = "AXIVESTRA Synopsis Creator interface"
      objective = "Inspect the current Documents workspace, Document Vault and document-agent API contracts. Build an integrated Synopsis Creator allowing the user to select multiple saved documents, choose synopsis type/sections, generate a preview, inspect source references and export PDF, Word and PowerPoint. The creator must be visible inside the existing Documents experience, not a standalone PDF or hidden settings route. Use responsive editorial layout, document cards, clear progress/error states and source-linked facts. Keep unknown fields explicitly unknown. Integrate without removing existing document workflows. Do not edit the document-agent backend."
      scope = @("src/SynopsisCreator.tsx", "src/App.tsx", "src/styles.css", "src/ui-experience.css", "tests/browser")
    },
    @{
      repository = "imtboss007/AXIVESTRA"
      base_branch = "main"
      role = "security_review"
      title = "Review WhatsApp and synopsis implementation contracts"
      objective = "Inspect the WhatsApp chat/document selection and synopsis interfaces in the existing main branch. Add focused security/contract tests for authentication, account ownership, manual chat selection, no background group ingestion, path/size/MIME checks, tenant/user boundaries, document ID authorization, source provenance, export file safety and human approval. Do not modify the WhatsApp or synopsis production components; create tests and a concise security findings document. Flag any assumptions about Baileys history sync that are not demonstrated by the installed version."
      scope = @("services/estateflow-whatsapp-hub/tests", "services/axivestra-document-agent", "scripts", "docs")
    }
  )
} | ConvertTo-Json -Depth 10

$result = Invoke-RestMethod -Uri "http://127.0.0.1:8899/v1/batches" -Method Post -Headers $headers -ContentType "application/json" -Body $body
$result | ConvertTo-Json -Depth 10
