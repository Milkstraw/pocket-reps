---
id: p1-test-first
phase: phase-1
topic: pytest
title: Your first pytest tests
minutes: 4
links:
  - { title: "pytest: Get started", url: "https://docs.pytest.org/" }
relatedCards: [p1-test-002, p1-test-003, p1-test-005]
---

A test is a small function that calls your code and checks the result. pytest finds and runs them for you.

## Setup

```bash
pip install pytest
```

Put tests in a `tests/` folder, in files named `test_*.py`, with functions named `test_*`. Run `pytest` from the project root.

## A first test

```python
# calc.py
from decimal import Decimal

def remaining_balance(commitment: Decimal, funded: list[Decimal]) -> Decimal:
    return commitment - sum(funded, Decimal(0))
```

```python
# tests/test_calc.py
from decimal import Decimal
from calc import remaining_balance

def test_remaining_balance_subtracts_funded_draws():
    # Arrange
    commitment = Decimal("100000")
    funded = [Decimal("25000"), Decimal("10000.50")]
    # Act
    result = remaining_balance(commitment, funded)
    # Assert
    assert result == Decimal("64999.50")
```

Plain `assert` is all you need. When it fails, pytest shows both sides of the comparison.

## Arrange, Act, Assert

Set up inputs, call the code once, check the result. Keeping tests in that shape makes them easy to read months later.

## Useful flags

- `pytest -v` shows each test name.
- `pytest -x` stops at the first failure.
- `pytest -k balance` runs only tests whose names match.

## Name tests for what should be true

`test_final_draw_cannot_exceed_remaining_balance` tells you what broke before you open the file. `test_2` doesn't.

## Start with the money

You don't need to test everything at once. Start with the calculations a person would otherwise check by hand, because those are the bugs that cost real money.
