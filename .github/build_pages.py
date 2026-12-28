"""Build the public files from the commit, outside the working tree."""
from pathlib import Path
import shutil
import subprocess
import sys

out = Path(sys.argv[1]).resolve()
if out.is_relative_to(Path.cwd()) or out.exists():
    raise SystemExit("Choose a fresh build directory outside the checkout")
out.mkdir()
total = 0
files = subprocess.check_output(["git", "ls-files", "-z"]).decode("utf-8")
for name in files.split("\0"):
    p = Path(name)
    if not name or any(s.startswith(".") for s in p.parts) or p.is_symlink():
        continue
    if "node_modules" in p.parts or "__pycache__" in p.parts or p.suffix in {".log", ".pyc"}:
        continue
    dest = out / p
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(p, dest)
    total += dest.stat().st_size

if not (out / "index.html").is_file():
    raise SystemExit("Missing site entrance")
print(f"Pages site: {total:,} bytes")
if total > 980_000_000:
    raise SystemExit("Site exceeds the 980 MB publishing budget. Move downloads to Releases.")
