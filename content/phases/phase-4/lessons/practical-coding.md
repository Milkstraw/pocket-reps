---
id: p4-code-interview
phase: phase-4
topic: practical-coding
title: "Interview-level coding: a worked duplicate check"
minutes: 5
links:
  - { title: "Python docs: collections", url: "https://docs.python.org/3/library/collections.html" }
relatedCards: [p4-code-005, p4-code-003, p4-code-006]
---

By the second wave you've sat a few coding rounds. The bar is the same, but the tasks get one more twist: a date window, a grouping, or a requirement added halfway through. Here's a full worked task.

## The task

Flag a draw request as a possible duplicate if the same loan asked for the same amount within 7 days.

```python
from datetime import date

def dupes(reqs):
    seen, out = {}, []
    for r in sorted(reqs, key=lambda r: r["date"]):
        key = (r["loan"], r["amount"])
        if key in seen and (r["date"] - seen[key]).days <= 7:
            out.append(r["id"])
        seen[key] = r["date"]
    return out

def test_flags_repeat():
    reqs = [{"id": 1, "loan": "A", "amount": 500, "date": date(2028, 1, 1)},
            {"id": 2, "loan": "A", "amount": 500, "date": date(2028, 1, 5)}]
    assert dupes(reqs) == [2]
```

## What to say while you write it

- **Why sort first:** the window only makes sense in time order.
- **Why a tuple key:** a duplicate means the same loan *and* the same amount.
- **Cost:** O(n log n) for the sort, then one pass.
- **Next tests:** exactly 7 days apart (flagged), 8 days (not flagged), same amount on a different loan (not flagged).

When the interviewer adds "amounts within $50 count too", restate it, add a failing test, and then change the key logic. That habit is what they're really checking.
