---
id: p1-git-branches
phase: phase-1
topic: git
title: Branches and pull requests
minutes: 4
relatedCards: [p1-git-008, p1-git-009, p1-git-019]
---

A **branch** is just a name pointing at a commit. When you commit on a branch, the name moves forward. That's all it is, which is why branches are cheap and you should use them freely.

## The workflow

```bash
git switch -c add-logging    # new branch from where you are
# ...edit, add, commit a few times...
git push -u origin add-logging
```

Then open a **pull request** on GitHub: a proposal to merge `add-logging` into `main`. The PR shows the diff, runs your tests in CI, and is where review happens. Even working solo, a PR is a good moment to reread your own change.

## Merge vs rebase

Both bring changes from one branch into another.

- **Merge** joins the two histories with a merge commit. Nothing is rewritten.
- **Rebase** replays your commits on top of the other branch for a straight-line history, giving them new hashes.

Rule of thumb: rebase your own unshared work if you like a tidy history; never rebase commits other people already have.

## Conflicts

When two branches change the same lines, Git stops and marks the file:

```
<<<<<<< HEAD
rate = Decimal("0.02")
=======
rate = Decimal("0.025")
>>>>>>> add-fees
```

Decide what the code should be, delete the markers, `git add` the file, and continue. Conflicts are normal; they're Git asking a question it can't answer.

## Undoing safely

- `git restore file` discards uncommitted edits to a file.
- `git revert <hash>` adds a new commit that undoes an old one. Safe on shared branches.
- `git reset --hard` throws work away. Use only on commits you haven't pushed.
