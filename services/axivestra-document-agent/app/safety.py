from __future__ import annotations

import re
import stat
import zipfile
from pathlib import Path, PurePosixPath

MAX_FILES = 40
MAX_FILE_BYTES = 50 * 1024 * 1024
MAX_BATCH_BYTES = 120 * 1024 * 1024
MAX_EXPANDED_BYTES = 180 * 1024 * 1024
MAX_ZIP_RATIO = 120
ALLOWED_EXTENSIONS = {
    ".pdf", ".png", ".jpg", ".jpeg", ".webp", ".tif", ".tiff", ".bmp",
    ".docx", ".pptx", ".xlsx", ".csv", ".txt", ".md", ".html"
}


def safe_filename(value: str) -> str:
    raw = str(value or "document").replace(chr(0), "").replace(chr(92), "/")
    name = PurePosixPath(raw).name
    name = re.sub(r"[^A-Za-z0-9._() -]+", "_", name).strip(" .")
    return (name or "document")[:180]


def validate_document_name(name: str) -> None:
    suffix = Path(name).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS and suffix != ".zip":
        raise ValueError(f"Unsupported file type: {suffix or 'no extension'}")


def safe_extract_zip(payload: bytes, target: Path) -> list[Path]:
    target.mkdir(parents=True, exist_ok=True)
    extracted: list[Path] = []
    total = 0
    try:
        archive = zipfile.ZipFile(__import__("io").BytesIO(payload))
    except zipfile.BadZipFile as exc:
        raise ValueError("The ZIP archive is damaged or invalid.") from exc

    with archive:
        entries = [item for item in archive.infolist() if not item.is_dir()]
        if len(entries) > MAX_FILES:
            raise ValueError(f"ZIP contains more than {MAX_FILES} files.")
        for item in entries:
            raw = item.filename.replace(chr(92), "/")
            pure = PurePosixPath(raw)
            mode = item.external_attr >> 16
            if pure.is_absolute() or any(part in ("..", "") for part in pure.parts):
                raise ValueError("ZIP contains an unsafe path.")
            if mode and stat.S_ISLNK(mode):
                raise ValueError("ZIP symbolic links are not accepted.")
            if re.match(r"^[A-Za-z]:", raw):
                raise ValueError("ZIP contains a drive-qualified path.")
            name = safe_filename(pure.name)
            if name.lower().endswith(".zip"):
                raise ValueError("Nested ZIP archives are not supported.")
            validate_document_name(name)
            if item.file_size > MAX_FILE_BYTES:
                raise ValueError("ZIP entry exceeds the 50 MB file-size limit.")
            total += item.file_size
            if total > MAX_EXPANDED_BYTES:
                raise ValueError("ZIP expands beyond the configured safety limit.")
            if item.compress_size == 0 and item.file_size > 0:
                raise ValueError("ZIP has an invalid compression ratio.")
            if item.compress_size and item.file_size / item.compress_size > MAX_ZIP_RATIO:
                raise ValueError("ZIP compression ratio exceeds the safety limit.")
            destination = (target / name).resolve()
            suffix = Path(name).suffix
            stem = Path(name).stem
            collision = 1
            while destination.exists():
                collision += 1
                name = f"{stem}-{collision}{suffix}"
                destination = (target / name).resolve()
            if target.resolve() not in destination.parents:
                raise ValueError("ZIP entry escapes the extraction directory.")
            with archive.open(item, "r") as source, destination.open("xb") as output:
                copied = 0
                while True:
                    chunk = source.read(1024 * 1024)
                    if not chunk:
                        break
                    copied += len(chunk)
                    if copied > MAX_FILE_BYTES:
                        raise ValueError("ZIP entry expanded beyond its file-size limit.")
                    output.write(chunk)
            extracted.append(destination)
    return extracted


def validate_batch_sizes(sizes: list[int]) -> None:
    if not sizes:
        raise ValueError("Select at least one document.")
    if len(sizes) > MAX_FILES:
        raise ValueError(f"Upload no more than {MAX_FILES} files at once.")
    if any(size <= 0 or size > MAX_FILE_BYTES for size in sizes):
        raise ValueError("Each file must be between 1 byte and 50 MB.")
    if sum(sizes) > MAX_BATCH_BYTES:
        raise ValueError("Combined upload exceeds the 120 MB batch limit.")
