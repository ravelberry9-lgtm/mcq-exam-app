"""Serve the original Unit 3 book as one seekable PDF on mobile and desktop."""
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Lock

from flask import send_file

NAME = "G1P_Unit3_Main_Final_1.pdf"
DIGEST = "2d146cb98645a0560d73c2edc2accecb691103db9434b3f7ede85f6f62d66435"
SIZE = 22_531_740
PARTS = Path(__file__).resolve().parents[2] / "content" / "g1-unit3"


def _assemble(cache):
    # GitHub upload size limits require parts. Publish only after verification.
    dest = cache / NAME
    if dest.is_file() and dest.stat().st_size == SIZE:
        return dest

    digest = sha256()
    path = cache / "assembling.tmp"
    try:
        with path.open("wb") as out:
            for i in range(7):
                with (PARTS / f"{NAME}.part{i:02d}").open("rb") as part:
                    for block in iter(lambda: part.read(256 * 1024), b""):
                        digest.update(block)
                        out.write(block)
        if path.stat().st_size != SIZE or digest.hexdigest() != DIGEST:
            raise ValueError("Unit 3 PDF verification failed")
        path.replace(dest)
    finally:
        path.unlink(missing_ok=True)
    return dest


def register_book(app):
    lock = Lock()
    folder = None

    @app.get("/static/books/g1-unit3/" + NAME)
    def unit3_original_book():
        nonlocal folder
        with lock:
            if folder is None:
                folder = TemporaryDirectory(prefix="unit3-")
            pdf = _assemble(Path(folder.name))
        return send_file(pdf, mimetype="application/pdf", download_name=NAME,
                         conditional=True, etag=DIGEST, max_age=86400)
