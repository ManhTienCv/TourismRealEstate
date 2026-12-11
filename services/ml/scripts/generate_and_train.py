"""
CI & CLI compatibility wrapper that delegates directly to services/ml/app/train.py.
Keeps `.github/workflows/ci.yml` (`python services/ml/scripts/generate_and_train.py`)
100% aligned with `python services/ml/app/train.py`.
"""

from __future__ import annotations

import sys
from pathlib import Path

ML_ROOT = Path(__file__).resolve().parents[1]
if str(ML_ROOT) not in sys.path:
    sys.path.insert(0, str(ML_ROOT))

from app.train import train_and_save_all  # noqa: E402

if __name__ == "__main__":
    train_and_save_all()
