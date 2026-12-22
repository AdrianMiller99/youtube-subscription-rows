"""Build the unpacked Chrome extension ZIP from reviewed files only."""

import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "YouTube-Rows"
OUTPUT = ROOT / "dist" / "YouTube-Rows.zip"
SCRIPT = "subscription-rows.user.js"


def build():
    files = {
        "manifest.json": SOURCE / "manifest.json",
        SCRIPT: SOURCE / SCRIPT,
        "README.txt": SOURCE / "README.txt",
        "LICENSE": ROOT / "LICENSE",
    }
    for path in files.values():
        if path.resolve() != path:
            raise ValueError(f"Refusing to package a symlink at {path.name}")

    manifest = json.loads(files["manifest.json"].read_bytes())
    version = re.search(r"^// @version\s+(\S+)", files[SCRIPT].read_text("utf-8"), re.M)
    if not version or version[1] != manifest["version"]:
        raise ValueError("Manifest and userscript versions differ")
    if manifest["content_scripts"][0]["js"] != [SCRIPT]:
        raise ValueError("Unexpected script in the manifest")

    OUTPUT.parent.mkdir(exist_ok=True)
    with ZipFile(OUTPUT, "w") as archive:
        for name, path in files.items():
            # Use stable timestamps and permissions instead of local file metadata.
            entry = ZipInfo(f"YouTube-Rows/{name}")
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
    print(f"Built {OUTPUT.relative_to(ROOT)} (v{manifest['version']})")


if __name__ == "__main__":
    build()
