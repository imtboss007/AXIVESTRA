from __future__ import annotations

import pytest

from app import publisher


def test_copy_artifact_rejects_symlinked_artifact_parent(tmp_path):
    files_dir = tmp_path / "artifact" / "files"
    files_dir.mkdir(parents=True)
    outside = tmp_path / "outside"
    outside.mkdir()
    (outside / "secret.txt").write_text("not for publication", encoding="utf-8")
    (files_dir / "linked").symlink_to(outside, target_is_directory=True)
    target = tmp_path / "checkout"
    target.mkdir()

    with pytest.raises(RuntimeError, match="Symbolic link"):
        publisher._copy_artifact(
            {"changed": ["linked/secret.txt"], "deleted": []},
            files_dir,
            target,
        )


def test_copy_artifact_copies_regular_file(tmp_path):
    files_dir = tmp_path / "artifact" / "files"
    (files_dir / "src").mkdir(parents=True)
    (files_dir / "src" / "feature.txt").write_text("reviewable change", encoding="utf-8")
    target = tmp_path / "checkout"
    target.mkdir()

    publisher._copy_artifact(
        {"changed": ["src/feature.txt"], "deleted": []},
        files_dir,
        target,
    )

    assert (target / "src" / "feature.txt").read_text(encoding="utf-8") == "reviewable change"


def test_publisher_rejects_secret_paths():
    with pytest.raises(RuntimeError, match="Sensitive path"):
        publisher._path(".env")
    with pytest.raises(RuntimeError, match="Unsafe artifact path"):
        publisher._path("../outside.txt")
