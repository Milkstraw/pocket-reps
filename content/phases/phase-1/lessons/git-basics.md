---
id: p1-git-basics
phase: phase-1
topic: git
title: Git in plain English
minutes: 4
links:
  - { title: "Missing Semester: Version Control (Git)", url: "https://missing.csail.mit.edu/" }
relatedCards: [p1-git-001, p1-git-003, p1-git-007]
---

Git records snapshots of your project over time. Each snapshot is a **commit**: the files as they were, plus a message, an author, a time, and a pointer to the commit before it. Follow the pointers and you have the project's full history.

## Three places your changes live

1. **Working directory**: the files you're editing.
2. **Staging area**: the changes you've picked for the next snapshot.
3. **Repository**: the saved commits.

The everyday loop:

```bash
git status          # what changed?
git diff            # show me the lines
git add calc.py     # stage this file
git commit -m "Round draw totals once, at the end"
```

Staging lets you commit related changes together and leave unrelated ones for later.

## Good commits

Small and focused: one logical change each. The message says what the change does, in the imperative: "Add tests for remaining balance," not "updates." Small commits make history readable and make a bad change easy to undo.

## What not to track

Create `.gitignore` before your first commit and list secrets (`.env`), dependencies (`.venv`, `node_modules`), and data exports. Once a secret is committed and pushed, assume it's exposed: change it, then clean the history.

## Remotes

GitHub hosts a copy of your repo called a **remote**, usually named `origin`. `git push` sends your commits up; `git pull` brings others' commits down. For a solo project, the remote is also your backup.

## Why bother when you work alone?

When something breaks, you can see exactly what changed and when. You can try ideas on a branch without risk. And when someone else needs to run your tool, the repo plus a README is the handoff. That's half of the Build depth gate.
