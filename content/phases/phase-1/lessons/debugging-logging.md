---
id: p1-debug-logging
phase: phase-1
topic: debugging
title: Logging that helps future you
minutes: 3
links:
  - { title: "Python docs: Logging HOWTO", url: "https://docs.python.org/3/howto/logging.html" }
relatedCards: [p1-debug-005, p1-debug-006, p1-debug-009]
---

`print` is fine while you're debugging at your desk. Logs are for finding out what happened when you weren't watching.

## Setup

```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
log = logging.getLogger(__name__)
```

Call `basicConfig` once, at the program's entry point. Every module gets its own logger with `getLogger(__name__)`.

## Levels

From least to most severe: **DEBUG, INFO, WARNING, ERROR, CRITICAL**. Set the level to INFO normally and DEBUG while investigating. Nothing in the code changes.

- DEBUG: details for chasing a bug.
- INFO: normal milestones ("Loaded 412 draws").
- WARNING: something odd but handled ("Draw 88 has no inspection date; using request date").
- ERROR: something failed.

## Write useful lines

Say what happened, to which thing, and why:

```python
log.warning("Draw %s rejected: amount %s exceeds remaining %s", draw_id, amount, remaining)
```

Passing values as arguments, instead of an f-string, lets logging skip the formatting when the level is off.

## Log errors with context

```python
try:
    process(draw)
except Exception:
    log.exception("Failed processing draw %s", draw.id)
    raise
```

`log.exception` includes the full traceback.

## Never log secrets

No passwords, API keys, tokens, or sensitive personal data. Logs get copied, shared, and kept for years.
