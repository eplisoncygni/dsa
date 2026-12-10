# DSA Mastery — 1-Year Senior Interview Tracker

Unified learning + spaced-repetition tracker across **all 21 DSA topics**, built for a C# engineer learning Python 3 as you go.

## Quick Start (Desktop + Antigravity Sync)

```bash
python3 serve.py
```

Open **http://localhost:8000** in your browser. Every Pass mark, timed drill, failure tag, and 1-line personal takeaway auto-saves to `progress.json` in this workspace so Antigravity can read it directly for coaching.

## Local Coding & Debugging in Zed (Pass 1)

Put your Pass 1 Python solutions in `solutions/` and use `solutions/helpers.py` (`build_tree`, `build_list`, `list_to_array`) to run and debug locally:

```python
from helpers import build_tree

root = build_tree([-10, 9, 20, None, None, 15, 7])
```

- **Pass 1 (Learn):** Zed + debugger/prints OK. Read `Py + C#` side-by-side templates.
- **Pass 2 (+3d, Recall):** Cold, no debugger, no AI autocomplete — dry-run 1 normal + 1 edge case by hand before running.
- **Pass 3 (+14d, Speed):** Timed inside the Drill tab + 5-Habit Senior Checklist.

## Phone Access (Optional)

You can open `index.html` directly or push this folder to a private/public GitHub repo with **GitHub Pages** enabled to read theory and run **90-Second Recognition Sprints** on your phone. Use **Export JSON / Import JSON** in the Progress tab to move progress between devices if not using `serve.py`.
