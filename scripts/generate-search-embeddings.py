"""Compatibility entry point; the shared Node generator also runs during builds.

Usage: OPENROUTER_API_KEY=... python scripts/generate-search-embeddings.py
Requires the project's Node dependencies (npm install).
"""

import subprocess
from pathlib import Path


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    subprocess.run(["npm", "run", "search:embeddings"], cwd=root, check=True)
