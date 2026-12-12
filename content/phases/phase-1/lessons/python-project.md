---
id: p1-py-project
phase: phase-1
topic: python
title: From script to project
minutes: 4
links:
  - { title: "CS50's Introduction to Programming with Python", url: "https://cs50.harvard.edu/python/" }
relatedCards: [p1-py-009, p1-py-010, p1-py-012]
---

A script works for you, today, on your machine. A project works for someone else, next year, on theirs. Build depth is about crossing that gap. Here's what changes.

## Its own environment

```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

A virtual environment keeps this project's packages separate from every other project's. `requirements.txt` lists them with pinned versions so everyone installs the same thing.

## Functions, not one long file

Break the work into small functions with clear names: `load_draws(path)`, `remaining_balance(loan, draws)`, `write_report(rows, path)`. Each does one thing and can be tested alone. Keep the math pure (inputs in, result out) and push file and network access to the edges.

## A main guard

```python
def main():
    ...

if __name__ == "__main__":
    main()
```

Now the file runs as a script but can also be imported by tests without doing anything.

## No hard-coded secrets or paths

Read config from environment variables or a config file. Commit an `.env.example` with fake values and put the real `.env` in `.gitignore`.

## Logging and tests

Replace `print` with `logging` so you can see what happened after the fact. Add pytest tests for the money math.

## A README a coworker can follow

What it does, how to install, how to configure, how to run, how to test. If a coworker can go from clone to working tool using only the README, you've shipped software, not a script.
