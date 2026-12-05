---
id: p1-py-money
phase: phase-1
topic: python
title: Money math in Python
minutes: 4
links:
  - { title: "Python docs: decimal module", url: "https://docs.python.org/3/library/decimal.html" }
relatedCards: [p1-py-001, p1-py-002, p1-py-024]
---

Try this in Python:

```python
>>> 0.1 + 0.2
0.30000000000000004
```

Floats store numbers in binary, and most decimal fractions can't be represented exactly. For a physics simulation that's fine. For a draw that has to match a bank transfer to the cent, it isn't.

## Use Decimal or whole cents

```python
from decimal import Decimal, ROUND_HALF_UP

amount = Decimal("125000.50")   # from a string, not a float
fee = amount * Decimal("0.02")
fee = fee.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
```

Build Decimals from **strings**. `Decimal(125000.50)` copies the float's error into the Decimal. The other option is storing integer cents (`12500050`) and only formatting as dollars for display.

## Round once, with a stated rule

Rounding at every step compounds error across many line items. Keep full precision through the math, round once at the end, and name the rule. Python's default for Decimals is banker's rounding (half to even); many financial rules expect half-up. Pick one on purpose and write it in a comment.

## Splits must add up

When you split a draw across budget lines, the rounded parts may not sum to the total. Decide where the leftover cent goes (often the last line) and test that the parts always add up exactly.

## Format at the edge

```python
f"${amount:,.2f}"   # $125,000.50
```

Formatting is for display. Do the math on Decimals, convert to text only when showing it, and parse text back to Decimal as soon as it comes in from a CSV or a form.
