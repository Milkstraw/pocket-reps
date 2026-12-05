---
id: p1-shell-basics
phase: phase-1
topic: shell
title: Finding your way around
minutes: 3
links:
  - { title: "Missing Semester: Course overview and the shell", url: "https://missing.csail.mit.edu/" }
relatedCards: [p1-shell-002, p1-shell-003, p1-shell-005]
---

The shell is a program that reads a command, runs it, and prints the result. Everything else builds on a few moves.

## Where am I, and what's here?

- `pwd` prints the folder you're in.
- `ls` lists what's in it. `ls -la` adds hidden files and details.
- `cd folder` moves into a folder; `cd ..` moves up; `cd ~` goes home; `cd -` goes back.

Press **Tab** to autocomplete names. If Tab doesn't complete, the thing you're typing probably doesn't exist where you think it does.

## Paths

An **absolute path** starts at the root: `/home/wil/projects/draws`. A **relative path** starts where you are: `projects/draws`. Scripts that use relative paths work only when run from the right folder, which is a common "works on my machine" bug.

## Making and moving things

- `mkdir -p reports/2027` makes folders, parents included.
- `cp a.csv b.csv` copies; `mv a.csv archive/` moves or renames.
- `rm file` deletes. `rm -rf folder` deletes a folder and everything in it, with no trash and no undo. Read the path twice.

## Looking inside files

- `head -n 5 draws.csv` shows the start; `tail -n 20 app.log` the end.
- `tail -f app.log` follows a log as it grows.
- `less file` scrolls through a big file; press `q` to quit.

## Getting help

`man ls` opens the manual. Many tools also take `--help`. Reading the built-in docs is often faster than searching.
