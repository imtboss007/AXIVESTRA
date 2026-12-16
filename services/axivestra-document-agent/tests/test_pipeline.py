import asyncio

from app.pipeline import _fallback_fields, _heuristic_document_type, _heuristic_module, _suggested_filename, routing_agent
from app.main import normalize_folder_path


def test_sale_deed_classification():
    module, confidence = _heuristic_module("ABSOLUTE SALE DEED between vendor and purchaser", "deed.pdf")
    assert module == "Property Sale"
    assert confidence > 0


def test_loan_classification():
    module, _ = _heuristic_module("Loan agreement and mortgage by borrower to lender", "loan.pdf")
    assert module == "Property Loans"


def test_extracts_amount_with_evidence():
    fields = _fallback_fields("The sale consideration is ₹4,34,00,000 dated 31.12.2024")
    assert any(row["key"] == "amount" and "4,34,00,000" in row["value"] for row in fields)


def test_extracts_party_phone_and_email_with_evidence():
    text = "Borrower: Jane Smith, Phone: +919876543210, Email: jane@example.com"
    fields = _fallback_fields(text)
    values = {row["key"]: row["value"] for row in fields}
    assert values["party_name"] == "Jane Smith"
    assert values["phone_number"] == "+919876543210"
    assert values["email"] == "jane@example.com"


def test_extracts_module_specific_party_roles_and_deed_number():
    text = "Seller: Jane Smith\nBuyer: John Brown\nDeed No: ABC/2024/123"
    fields = _fallback_fields(text)
    values = {row["key"]: row["value"] for row in fields}
    assert values["seller"] == "Jane Smith"
    assert values["buyer"] == "John Brown"
    assert values["deed_number"] == "ABC/2024/123"


def test_detects_sale_deed_as_document_type_separately_from_module():
    assert _heuristic_document_type("ABSOLUTE SALE DEED and sale consideration", "scan.pdf") == "Sale deed"


def test_detects_property_tax_receipt_category():
    assert _heuristic_document_type("Property tax paid receipt for assessment", "tax.pdf") == "Tax receipt"


def test_suggested_filename_uses_only_extracted_values_and_original_extension():
    fields = [{"key": "seller", "value": "Mohan Kumar"}, {"key": "deed_number", "value": "ABC/2024/15"}]
    name = _suggested_filename("Sale deed", "uploaded-scan.PDF", fields)
    assert name.startswith("Sale_deed_")
    assert name.endswith(".pdf")
    assert "Mohan_Kumar" in name
    assert "/" not in name


def test_fallback_extracts_expiry_and_renewal_dates():
    fields = _fallback_fields("Document valid until: 31.12.2027; Renewal date: 01.01.2028")
    values = {row["key"]: row["value"] for row in fields}
    assert values["expiry_date"] == "31.12.2027"
    assert values["renewal_date"] == "01.01.2028"


def test_selected_custom_module_is_preserved_for_approval():
    result = asyncio.run(routing_agent({
        "requested_module": "Custom Litigation Review",
        "verified_items": [{"file_id": "f1", "suggested_module": "Litigation"}]
    }))
    assert result["result"][0]["suggested_module"] == "Custom Litigation Review"
    assert result["result"][0]["routing_reason"] == "User-selected destination"


def test_normalizes_module_folder_path_and_rejects_traversal():
    assert normalize_folder_path("  Title Deeds \\  FY 2026-27 /  ") == "Title Deeds/FY 2026-27"
    try:
        normalize_folder_path("Title Deeds/../outside")
    except ValueError:
        pass
    else:
        raise AssertionError("Path traversal must be rejected")
