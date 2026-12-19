from pathlib import Path
from zipfile import ZIP_STORED, ZipFile
import sys

root = Path(__file__).resolve().parents[1]
output = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "release" / "AmongUsGPT-AllRoles-Mod.zip"
manifest = root / "mods" / "all-roles" / "manifest.json"
readme = root / "mods" / "all-roles" / "README.txt"

output.parent.mkdir(parents=True, exist_ok=True)
with ZipFile(output, "w", compression=ZIP_STORED) as archive:
    archive.write(manifest, "manifest.json")
    if readme.exists():
        archive.write(readme, "README.txt")

with ZipFile(output, "r") as archive:
    info = archive.getinfo("manifest.json")
    if info.compress_type != ZIP_STORED:
        raise SystemExit("manifest.json must be stored without compression")
    print(f"Created {output} ({output.stat().st_size} bytes), manifest stored uncompressed.")
