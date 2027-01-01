"""Run from repository root after build. Produce review inputs only, without signing or network calls."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys
import zipfile

dist = Path("dist")
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=False)
subprocess.run(["node", "scripts/check-standard-release.mjs"], check=True)
files = {}
for path in sorted(dist.rglob("*")):
    if path.is_symlink():
        raise ValueError(path)
    if path.is_file():
        if path.suffix not in (".css", ".js", ".html", ".webmanifest", ".png", ".txt"):
            raise ValueError(path)
        files[path.relative_to(dist).as_posix()] = path.read_bytes()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def pack(name, entries):
    archive = out / name
    with zipfile.ZipFile(archive, "x") as bundle:
        for key, data in sorted(entries.items()):
            bundle.writestr(zipfile.ZipInfo(key), data, compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(archive) as bundle:
        if bundle.testzip() or sorted(bundle.namelist()) != sorted(entries):
            raise ValueError(name)
        for key, data in entries.items():
            if bundle.read(key) != data:
                raise ValueError(key)


pack("MQSIO-web.zip", files)
(out / "web.sha256").write_text("".join(f"{digest(v)}  {k}\n" for k, v in files.items()))
manifest = json.loads(files["manifest.webmanifest"])
common = {icon["src"]: files[icon["src"]] for icon in manifest["icons"]}
common["manifest.webmanifest"] = files["manifest.webmanifest"]
common["mqsio-icon-180.png"] = files["mqsio-icon-180.png"]
common["review.md"] = Path("docs/MQSIO_STANDARD_PACKAGING.md").read_bytes()
for target, required in {
    "android-twa": ["packageId", "versionCode", "playAppSigningCertificateSha256", "uploadKeyOwner"],
    "windows-msix": ["identityName", "publisher", "publisherDisplayName", "packageVersion", "reservedStoreName"],
}.items():
    review = {
        "target": target, "status": "inputs only", "approvedHttpsOrigin": None,
        "displayName": manifest["name"], "webVersion": json.loads(Path("package.json").read_text())["version"],
        "manifestPath": "/manifest.webmanifest", "startPath": "/", "scope": manifest["scope"],
        "themeColor": manifest["theme_color"], "webArchiveSHA256": digest((out / "MQSIO-web.zip").read_bytes()),
        "ownerInputs": dict.fromkeys(required),
    }
    pack(target + "-inputs.zip", {**common, "review.json": json.dumps(review, indent=2).encode()})
(out / "SHA256SUMS").write_text("".join(
    f"{digest(p.read_bytes())}  {p.name}\n" for p in sorted(out.iterdir())))
