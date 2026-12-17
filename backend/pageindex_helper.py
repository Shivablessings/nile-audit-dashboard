"""
PageIndex helper for Nile Audit Dashboard & Hotel Audit PDFs.
Generates vectorless, page-cited JSON trees from multi-page audit PDFs.
"""
import json
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, Optional

PAGEINDEX_DIR = Path(r"D:\Development\tools\PageIndex")
PAGEINDEX_SCRIPT = PAGEINDEX_DIR / "run_pageindex.py"
PAGEINDEX_PYTHON = PAGEINDEX_DIR / ".venv" / "Scripts" / "python.exe"


def index_audit_pdf(pdf_path: str, output_dir: Optional[str] = None, mode: str = "flash") -> Dict[str, Any]:
    """Run PageIndex on an audit PDF and return the parsed page-tree JSON."""
    pdf = Path(pdf_path)
    if not pdf.exists():
        return {"ok": False, "error": f"PDF not found: {pdf}"}
    if not PAGEINDEX_SCRIPT.exists():
        return {"ok": False, "error": f"PageIndex script not found: {PAGEINDEX_SCRIPT}"}

    py_exe = str(PAGEINDEX_PYTHON) if PAGEINDEX_PYTHON.exists() else sys.executable
    cmd = [py_exe, str(PAGEINDEX_SCRIPT), "--pdf_path", str(pdf), "--mode", mode, "--no-summary"]
    res = subprocess.run(cmd, cwd=str(PAGEINDEX_DIR), capture_output=True, text=True)

    results_dir = PAGEINDEX_DIR / "results"
    expected_json = results_dir / f"{pdf.stem}_structure.json"
    if expected_json.exists():
        tree = json.loads(expected_json.read_text(encoding="utf-8"))
        if output_dir:
            out_path = Path(output_dir) / expected_json.name
            out_path.parent.mkdir(parents=True, exist_ok=True)
            out_path.write_text(json.dumps(tree, indent=2), encoding="utf-8")
        return {"ok": True, "json_path": str(expected_json), "nodes": len(tree) if isinstance(tree, list) else 1}

    return {"ok": res.returncode == 0, "stdout": res.stdout[-500:], "stderr": res.stderr[-500:]}
