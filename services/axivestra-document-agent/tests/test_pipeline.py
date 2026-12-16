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
