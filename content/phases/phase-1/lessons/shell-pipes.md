---
id: p1-shell-pipes
phase: phase-1
topic: shell
title: Pipes, redirects, and exit codes
minutes: 4
relatedCards: [p1-shell-008, p1-shell-009, p1-shell-016]
---

The shell's real power is combining small programs. Three ideas make that work.

## Pipes

`|` sends one command's output into the next command's input.

```bash
grep ERROR app.log | wc -l
```

That counts error lines. Chain more steps to answer real questions:

```bash
cut -d, -f3 draws.csv | sort | uniq -c
```

Take column 3, sort it, count each distinct value: a quick tally of draws by status.

## Redirects

- `>` writes output to a file, replacing what was there.
- `>>` appends to the file.
- `2>` redirects error output, which is a separate stream (stderr).
- `> all.txt 2>&1` captures both.

## Exit codes

Every command ends with a number: `0` for success, anything else for failure. `echo $?` shows the last one. Scripts and CI depend on these.

- `a && b` runs `b` only if `a` succeeded: `pytest && git push`.
- `a || b` runs `b` only if `a` failed.
- `a ; b` runs both regardless.

## Environment variables

Programs read config from named values like `PATH` and `DATABASE_URL`. `export NAME=value` sets one for programs you start from this shell. Keep secrets in environment variables or files, not typed into commands, where they end up in your history.

## Why it matters

These pieces turn a five-minute manual check into a one-line command you can rerun any time, and they're the same building blocks used in deploy scripts and CI.
