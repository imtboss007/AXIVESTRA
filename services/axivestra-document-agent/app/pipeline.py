from __future__ import annotations

import asyncio
import json
import os
import re
from pathlib import Path
from typing import Any, TypedDict

import httpx
from langgraph.graph import END, START, StateGraph

MODULES = [
    "Property Sale", "Property Loans", "JV / JDA / JD", "SR Rate Settlement",
    "Agricultural Land", "Commercial Land", "Startup", "Equity",
    "Unsecured Company Loan", "Personal Loan", "Housing Loan", "House Purchase",
    "Litigation", "Fund & Portfolio Management", "Investor Relations",
    "Compliance & KYC", "Sharing Property", "Financials", "Contacts"
]

DOCUMENT_TYPES = [
    "Sale deed", "Tax receipt", "Encumbrance Certificate", "RTC / Pahani", "Khata",
    "Loan / Mortgage document", "JV / JDA agreement", "Legal opinion", "Court order / filing",
    "Identity / KYC", "Bank statement", "Payment receipt", "Other"
]

class AgentState(TypedDict, total=False):
    source_files: list[dict[str, Any]]
    requested_module: str
    parsed_items: list[dict[str, Any]]
    classified_items: list[dict[str, Any]]
    extracted_items: list[dict[str, Any]]
    verified_items: list[dict[str, Any]]
    result: list[dict[str, Any]]


def _local_model_config() -> tuple[str, str]:
    return os.getenv("OLLAMA_BASE_URL", "").strip().rstrip("/"), os.getenv("OLLAMA_MODEL", "").strip()


async def _ollama_json(prompt: str, system: str) -> dict[str, Any] | None:
    base, model = _local_model_config()
    if not base or not model:
        return None
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(120.0, connect=3.0)) as client:
            response = await client.post(base + "/api/chat", json={
                "model": model, "stream": False, "format": "json",
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": prompt[:24000]}
                ]
            })
            response.raise_for_status()
            parsed = json.loads(response.json().get("message", {}).get("content", ""))
            return parsed if isinstance(parsed, dict) else None
    except Exception:
        return None


def _heuristic_module(text: str, filename: str) -> tuple[str, float]:
    source = (filename + "\n" + text[:12000]).lower()
    rules = [
        ("Litigation", ["petition", "plaint", "written statement", "court", "case no", "fir", "affidavit", "order", "judgment", "high court"]),
        ("Property Loans", ["loan agreement", "sanction letter", "mortgage", "hypothecation", "loan account", "borrower", "lender", "interest rate"]),
        ("Property Sale", ["sale deed", "absolute sale", "purchaser", "vendor", "consideration", "registration"]),
        ("Sharing Property", ["partition deed", "gift deed", "release deed", "co-owner", "undivided share"]),
        ("SR Rate Settlement", ["guidance value", "guidance rate", "settlement amount", "sr rate"]),
        ("Agricultural Land", ["rtc", "pahani", "survey number", "agricultural land"]),
        ("Commercial Land", ["commercial property", "commercial land", "lease deed"]),
        ("Compliance & KYC", ["pan card", "aadhaar", "kyc", "beneficial owner", "identity proof"]),
        ("Financials", ["bank statement", "ledger", "account statement", "debit", "credit", "transaction"]),
        ("Contacts", ["passport", "contact details", "telephone", "address proof"])
    ]
    scores = [(module, sum(1 for term in terms if term in source)) for module, terms in rules]
    best = max(scores, key=lambda row: row[1])
    if best[1] == 0:
        return "All Properties", 0.25
    return best[0], min(0.95, 0.45 + best[1] * 0.1)



def _heuristic_document_type(text: str, filename: str) -> str:
    source = (filename + "\n" + text[:12000]).casefold()
    rules = [
        ("Sale deed", ["sale deed", "absolute sale", "sale consideration", "vendor and purchaser", "purchaser and vendor"]),
        ("Tax receipt", ["property tax receipt", "tax paid receipt", "property tax", "tax challan", "municipal tax"]),
        ("Encumbrance Certificate", ["encumbrance certificate", "form 15", "form 16", "nil encumbrance"]),
        ("RTC / Pahani", ["rtc", "pahani", "record of rights", "mutation extract"]),
        ("Khata", ["khata certificate", "khata extract", "e-khata", "khatha"]),
        ("Loan / Mortgage document", ["loan agreement", "sanction letter", "mortgage deed", "hypothecation", "loan account"]),
        ("JV / JDA agreement", ["joint development agreement", " jda", "joint venture agreement", "development agreement"]),
        ("Legal opinion", ["legal opinion", "title opinion", "advocate opinion", "title search report"]),
        ("Court order / filing", ["court order", "judgment", "petition", "plaint", "written statement", "high court", "district court"]),
        ("Identity / KYC", ["aadhaar", "pan card", "passport", "know your customer", "kyc"]),
        ("Bank statement", ["bank statement", "account statement", "statement of account", "passbook"]),
        ("Payment receipt", ["payment receipt", "money receipt", "receipt voucher", "acknowledgement of payment"]),
    ]
    scored = [(kind, sum(1 for term in terms if term in source)) for kind, terms in rules]
    best = max(scored, key=lambda row: row[1])
    return best[0] if best[1] else "Other"


def _suggested_filename(document_type: str, original_filename: str, fields: list[dict[str, Any]]) -> str:
    values = {str(row.get("key", "")): str(row.get("value", "")).strip() for row in fields if row.get("value")}
    parts = [document_type]
    for key in ("property_name", "asset_name", "party_name", "seller", "buyer", "deed_number", "document_number", "survey_number", "document_date"):
        value = values.get(key, "")
        if value and value.casefold() not in {part.casefold() for part in parts}:
            parts.append(value)
        if len(parts) >= 4:
            break
    stem = "_".join(parts)
    stem = re.sub(r"[^A-Za-z0-9_-]+", "_", stem).strip("_-")[:100] or "AXIVESTRA_Document"
    suffix = Path(original_filename).suffix.lower() or ".pdf"
    return stem + suffix

def _fallback_fields(text: str) -> list[dict[str, Any]]:
    fields: list[dict[str, Any]] = []
    patterns = [
        ("document_date", r"\b(?:date|dated|executed on|registered on)\s*[:\-]?\s*((?:\d{1,2}[./-]){2}\d{2,4}|(?:19|20)\d{2}-\d{2}-\d{2})"),
        ("expiry_date", r"\b(?:expiry|expires|valid until|valid up to)\s*(?:date)?\s*[:\-]?\s*((?:\d{1,2}[./-]){2}\d{2,4}|(?:19|20)\d{2}-\d{2}-\d{2})"),
        ("renewal_date", r"\b(?:renewal|renew by|renewal due)\s*(?:date)?\s*[:\-]?\s*((?:\d{1,2}[./-]){2}\d{2,4}|(?:19|20)\d{2}-\d{2}-\d{2})"),
        ("property_name", r"\b(?:property name|name of property|property known as)\s*[:\-]\s*([^\n;]{3,120})"),
        ("document_number", r"\b(?:document|registration|instrument)\s*(?:no\.?|number)\s*[:#\-]?\s*([A-Z0-9/ -]{2,40})"),
        ("survey_number", r"\b(?:survey|sy\.?|s\.?\s*no\.?)\s*(?:no\.?)?\s*[:#\-]?\s*([A-Z0-9/ -]{1,30})"),
        ("case_number", r"\b(?:case|petition|o\.?\s*s\.?|w\.?\s*p\.?)\s*(?:no\.?)?\s*[:#\-]?\s*([A-Z0-9/(). -]{2,40})"),
        ("interest_rate", r"\b(?:interest|rate)\s*(?:@|of|is|:)?\s*(\d+(?:\.\d+)?)\s*%"),
        ("amount", r"(?:₹|INR\b|Rs\.?\s*)\s*([\d,]+(?:\.\d{1,2})?)"),
        ("party_name", r"\b(?:seller|buyer|borrower|lender|vendor|purchaser|applicant|beneficiary|account holder)\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{2,80})"),
        ("seller", r"\b(?:seller|vendor)\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{2,80})"),
        ("buyer", r"\b(?:buyer|purchaser)\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{2,80})"),
        ("borrower", r"\b(?:borrower|applicant)\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{2,80})"),
        ("lender", r"\b(?:lender|mortgagee)\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{2,80})"),
        ("landowner", r"\blandowner\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{2,80})"),
        ("developer", r"\bdeveloper\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{2,80})"),
        ("beneficiary", r"\bbeneficiary\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{2,80})"),
        ("property_address", r"\b(?:property address|address of property|property situated at)\s*[:\-]\s*([^\n;]{5,160})"),
        ("deed_number", r"\b(?:deed|document|registration)\s*(?:no\.?|number)\s*[:#\-]?\s*([A-Z0-9/ -]{2,40})"),
        ("phone_number", r"((?:\+?91[\s-]?)?[6-9]\d{9})"),
        ("email", r"(\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b)")
    ]
    for key, pattern in patterns:
        for match in re.finditer(pattern, text, flags=re.IGNORECASE):
            value = match.group(1).strip(" .,:;-")
            if not value:
                continue
            start, end = max(0, match.start() - 90), min(len(text), match.end() + 90)
            fields.append({
                "key": key, "value": value,
                "evidence": re.sub(r"\s+", " ", text[start:end]).strip(),
                "confidence": 0.62, "method": "pattern"
            })
            if len(fields) >= 40:
                return fields
    return fields


async def _parse_one(source: dict[str, Any]) -> dict[str, Any]:
    path = Path(source["path"])
    try:
        if path.suffix.lower() in {".txt", ".md", ".csv", ".html"}:
            raw = path.read_text("utf-8", errors="replace")
            if path.suffix.lower() == ".html":
                raw = re.sub(r"<(script|style)[^>]*>[\s\S]*?</\1>", " ", raw, flags=re.I)
                raw = re.sub(r"<[^>]+>", " ", raw)
            return {**source, "text": raw[:150000], "parse_status": "parsed", "warnings": []}
        from docling.document_converter import DocumentConverter
        converter = DocumentConverter()
        converted = await asyncio.to_thread(converter.convert, str(path))
        markdown = converted.document.export_to_markdown()
        return {**source, "text": markdown[:150000], "parse_status": "parsed", "warnings": []}
    except Exception as exc:
        return {**source, "text": "", "parse_status": "failed", "warnings": ["Docling could not parse this file: " + str(exc)[:300]]}


async def parse_agent(state: AgentState) -> dict[str, Any]:
    # Bound simultaneous Docling conversions so a 40-file ZIP cannot exhaust local RAM.
    semaphore = asyncio.Semaphore(2)

    async def bounded_parse(item: dict[str, Any]) -> dict[str, Any]:
        async with semaphore:
            return await _parse_one(item)

    parsed = await asyncio.gather(*[bounded_parse(item) for item in state.get("source_files", [])])
    return {"parsed_items": parsed}


async def classification_agent(state: AgentState) -> dict[str, Any]:
    rows = []
    for item in state.get("parsed_items", []):
        module, confidence = _heuristic_module(item.get("text", ""), item.get("filename", ""))
        document_type = _heuristic_document_type(item.get("text", ""), item.get("filename", ""))
        local = await _ollama_json(
            "Classify this document. Return JSON keys document_type, module, confidence. Choose document_type from "
            + json.dumps(DOCUMENT_TYPES) + " and module from " + json.dumps(MODULES + ["All Properties"])
            + ". Document type is the actual paper (for example Sale deed or Tax receipt), not the AXIVESTRA workspace.\nFilename: "
            + item.get("filename", "") + "\nText:\n" + item.get("text", "")[:12000],
            "You are the AXIVESTRA document classification specialist. Use only supplied text. Never invent facts."
        )
        if local and local.get("module") in MODULES + ["All Properties"]:
            module = local["module"]
        if local and local.get("document_type") in DOCUMENT_TYPES:
            document_type = local["document_type"]
        if local:
            try:
                confidence = max(0.0, min(1.0, float(local.get("confidence", confidence))))
            except (ValueError, TypeError):
                pass
        rows.append({**item, "suggested_module": module, "suggested_document_type": document_type,
                     "classification_confidence": confidence})
    return {"classified_items": rows}


async def extraction_agent(state: AgentState) -> dict[str, Any]:
    rows = []
    for item in state.get("parsed_items", []):
        text = item.get("text", "")
        fields = _fallback_fields(text)
        local = await _ollama_json(
            "Extract only facts explicitly present in the document. Return JSON {"
            '\"fields\":[{\"key\":\"snake_case\",\"value\":\"string\",\"evidence\":\"short exact supporting excerpt\",\"confidence\":0.0}]}'
            "}. Do not infer missing values. Include parties, property address, survey number, dates, amounts, deed number, lender, borrower and case number only when visible.\n"
            "Filename: " + item.get("filename", "") + "\nDocument text:\n" + text[:18000],
            "You are the AXIVESTRA evidence extraction specialist. Evidence must be copied from the source text. Never guess or calculate."
        )
        if local and isinstance(local.get("fields"), list):
            clean = []
            for field in local["fields"][:60]:
                if not isinstance(field, dict) or not str(field.get("value", "")).strip():
                    continue
                try:
                    confidence = max(0.0, min(1.0, float(field.get("confidence", 0.5) or 0.5)))
                except (ValueError, TypeError):
                    confidence = 0.5
                clean.append({
                    "key": re.sub(r"[^a-z0-9_]+", "_", str(field.get("key", "field")).lower()).strip("_")[:60] or "field",
                    "value": str(field["value"])[:2000], "evidence": str(field.get("evidence", ""))[:1200],
                    "confidence": confidence, "method": "local_model"
                })
            if clean:
                fields = clean
        rows.append({**item, "fields": fields})
    return {"extracted_items": rows}


async def evidence_verification_agent(state: AgentState) -> dict[str, Any]:
    classified = {item["file_id"]: item for item in state.get("classified_items", [])}
    verified = []
    for item in state.get("extracted_items", []):
        classification = classified.get(item["file_id"], {})
        source_text = item.get("text", "")
        fields = []
        normalized_source = re.sub(r"\s+", " ", source_text).casefold()
        for field in item.get("fields", []):
            evidence = str(field.get("evidence", "")).strip()
            normalized_evidence = re.sub(r"\s+", " ", evidence).casefold()
            grounded = bool(normalized_evidence and normalized_evidence in normalized_source)
            confidence = float(field.get("confidence", 0.5) or 0.5)
            if field.get("method") == "local_model" and not grounded:
                confidence = min(confidence, 0.25)
            fields.append({**field, "evidence_verified": grounded if evidence else False, "confidence": confidence})
        full_text = re.sub(r"\s+", " ", source_text).strip()
        document_type = classification.get("suggested_document_type", "Other")
        suggested_filename = _suggested_filename(document_type, item["filename"], fields)
        verified.append({
            "file_id": item["file_id"], "filename": item["filename"], "suggested_filename": suggested_filename,
            "sha256": item["sha256"], "document_type": document_type,
            "suggested_module": classification.get("suggested_module", "All Properties"),
            "confidence": classification.get("classification_confidence", 0.0),
            "parse_status": item.get("parse_status", "failed"),
            "text_preview": full_text[:1200], "fields": fields, "warnings": item.get("warnings", [])
        })
    return {"verified_items": verified}


async def routing_agent(state: AgentState) -> dict[str, Any]:
    requested = str(state.get("requested_module", "")).strip()
    result = []
    for item in state.get("verified_items", []):
        row = dict(item)
        if requested in MODULES:
            row["suggested_module"] = requested
            row["routing_reason"] = "User-selected destination"
        else:
            row["routing_reason"] = "Suggested from document content; user approval required"
        row["approval_required"] = True
        result.append(row)
    return {"result": result}


def build_graph():
    graph = StateGraph(AgentState)
    graph.add_node("parse_agent", parse_agent)
    graph.add_node("classification_agent", classification_agent)
    graph.add_node("extraction_agent", extraction_agent)
    graph.add_node("evidence_verification_agent", evidence_verification_agent)
    graph.add_node("routing_agent", routing_agent)
    graph.add_edge(START, "parse_agent")
    graph.add_edge("parse_agent", "classification_agent")
    graph.add_edge("parse_agent", "extraction_agent")
    graph.add_edge("classification_agent", "evidence_verification_agent")
    graph.add_edge("extraction_agent", "evidence_verification_agent")
    graph.add_edge("evidence_verification_agent", "routing_agent")
    graph.add_edge("routing_agent", END)
    return graph.compile()


DOCUMENT_GRAPH = build_graph()


async def run_document_agents(source_files: list[dict[str, Any]], requested_module: str = "") -> list[dict[str, Any]]:
    output = await DOCUMENT_GRAPH.ainvoke({"source_files": source_files, "requested_module": requested_module})
    return output.get("result", [])
