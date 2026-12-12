---
id: p2-code-timed
phase: phase-2
topic: practical-coding
title: "Timed practical coding: small tasks, tests first"
minutes: 5
links:
  - { title: "pytest: Get started", url: "https://docs.pytest.org/en/stable/getting-started.html" }
  - { title: "Python docs: decimal", url: "https://docs.python.org/3/library/decimal.html" }
relatedCards: [p2-code-001, p2-code-003, p2-code-015]
---

FDE interview loops, at Palantir and the AI labs alike, keep a software-engineer-level coding bar. The tasks are usually practical rather than puzzles: parse this, total that, fix this function, add a feature. Practise them under a timer, starting now.

## The loop

1. **Restate the task** and write one input and its expected output. That example becomes your first test.
2. **Write two or three tests**: a typical case, an empty case and a boundary.
3. **Make the simplest version pass.** Brute force is fine.
4. **Add edge cases** and fix what breaks.
5. **Clean up and talk** about trade-offs with the time left.

## A 10-minute example

```python
def approved(requested, pct, budget, prior):
    supported = round(pct / 100 * budget) - prior
    return min(requested, max(0, supported))

def test_inspection_caps_request():
    assert approved(12_000, 60, 18_000, 0) == 10_800

def test_over_funded_line_gets_nothing():
    assert approved(5_000, 50, 20_000, 12_000) == 0
```

## Habits that score well

- Use money in integer cents or `Decimal`, never bare floats.
- Choose clear names over short ones: `remaining_holdback`, not `rh`.
- Keep the tests running and green at every step.
- When you get stuck, say so out loud and fall back to the simple version.

Practise one 20 to 45 minute task a week in your build block. The cards here keep the patterns fresh in between.
