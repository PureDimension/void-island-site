"""Record local Markdown modification times; this is not Git commit history."""
import json
from datetime import datetime, timezone
from pathlib import Path

root = Path(__file__).resolve().parents[1]
modified = {
    file.relative_to(root).as_posix(): datetime.fromtimestamp(file.stat().st_mtime, timezone.utc).isoformat()
    for file in sorted((root / "blog").glob("*/*.md"))
}
output = root / "data" / "blog-history.json"
output.parent.mkdir(exist_ok=True)
temporary = output.with_suffix(".tmp")
temporary.write_text(json.dumps({"lastModified": modified}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
temporary.replace(output)
print(f"Updated {output.name}: {len(modified)} articles")
