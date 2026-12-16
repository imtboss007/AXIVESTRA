from app.pipeline import _fallback_fields, _heuristic_module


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
