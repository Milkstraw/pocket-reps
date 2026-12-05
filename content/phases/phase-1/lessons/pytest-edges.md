---
id: p1-test-edges
phase: phase-1
topic: pytest
title: Testing the edges
minutes: 4
relatedCards: [p1-test-009, p1-test-008, p1-test-016]
---

The happy path usually works. Bugs live at the edges. A strong test suite for a draw calculator checks:

- A typical draw.
- Zero.
- Exactly the remaining balance.
- One cent over the remaining balance.
- An amount that forces a rounding decision.
- Empty input: a loan with no draws yet.

## Many cases, one test

```python
import pytest
from decimal import Decimal as D

@pytest.mark.parametrize("requested,remaining,ok", [
    (D("1000"), D("5000"), True),
    (D("5000"), D("5000"), True),
    (D("5000.01"), D("5000"), False),
    (D("0"), D("5000"), True),
])
def test_can_request_draw(requested, remaining, ok):
    assert can_request(requested, remaining) is ok
```

Each row runs as its own test and shows up separately in the results.

## Testing errors

```python
def test_negative_draw_is_rejected():
    with pytest.raises(ValueError):
        validate_draw(D("-100"))
```

## Test properties, not just examples

For a function that splits a draw across budget lines, the key property is that the parts add up exactly to the whole. Test that property directly, across several awkward amounts.

## Every bug becomes a test

When you find a bug, first write a test that fails because of it. Then fix the code and watch the test pass. These **regression tests** make sure the same mistake can't come back quietly.

## Keep tests independent

Each test sets up its own data and passes in any order. If a test depends on today's date, pass the date in as an argument instead of calling `date.today()` inside the function.
