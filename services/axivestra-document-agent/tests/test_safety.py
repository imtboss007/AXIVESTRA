from pathlib import Path
import io
import zipfile
import pytest
from app.safety import safe_extract_zip, safe_filename, validate_batch_sizes, validate_document_name


def test_safe_filename_removes_paths():
    assert safe_filename("../../Sale Deed.pdf") == "Sale Deed.pdf"


def test_validate_rejects_unknown_extension():
    with pytest.raises(ValueError):
        validate_document_name("payload.exe")


def test_safe_zip_extracts_valid_pdf(tmp_path: Path):
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w") as archive:
        archive.writestr("records/sale-deed.pdf", b"%PDF-test")
    files = safe_extract_zip(data.getvalue(), tmp_path / "extract")
    assert len(files) == 1
    assert files[0].name == "sale-deed.pdf"
    assert files[0].read_bytes() == b"%PDF-test"


def test_safe_zip_rejects_traversal(tmp_path: Path):
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w") as archive:
        archive.writestr("../outside.pdf", b"bad")
    with pytest.raises(ValueError):
        safe_extract_zip(data.getvalue(), tmp_path / "extract")


def test_batch_limits():
    validate_batch_sizes([1, 1024])
    with pytest.raises(ValueError):
        validate_batch_sizes([0])


def test_safe_zip_keeps_duplicate_basenames_separate(tmp_path: Path):
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w") as archive:
        archive.writestr("first/shared.pdf", b"first")
        archive.writestr("second/shared.pdf", b"second")
    files = safe_extract_zip(data.getvalue(), tmp_path / "extract")
    assert len(files) == 2
    assert files[0].name != files[1].name
    assert {path.read_bytes() for path in files} == {b"first", b"second"}
