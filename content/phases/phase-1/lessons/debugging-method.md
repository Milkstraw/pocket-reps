---
id: p1-debug-method
phase: phase-1
topic: debugging
title: A method for debugging
minutes: 4
links:
  - { title: "Missing Semester: Debugging and Profiling", url: "https://missing.csail.mit.edu/" }
relatedCards: [p1-debug-001, p1-debug-013, p1-debug-015]
---

Debugging feels like luck until you follow a method. This one works on almost everything.

## 1. Reproduce it

Make the bug happen on demand. Note the exact input, steps, and output. If you can't reproduce it, you can't tell whether a fix worked.

## 2. Read the error

Read the whole message. In a Python traceback, start at the bottom: the last line names the error, and the lines above show how you got there. Find the deepest line in your own code.

## 3. Shrink it

Cut the input down to the smallest case that still fails: one row instead of 4,000. A **minimal reproduction** often reveals the cause by itself.

## 4. Split the search

Check the data halfway through the process. Wrong already? The bug is earlier. Right? It's later. Repeat. A handful of checks finds a bug in a long pipeline.

## 5. Question assumptions

Most bugs are a false belief: the file has a header, ids are unique, amounts are numbers, not text. Print or assert each one.

## 6. Ask what changed

If it worked yesterday, something changed: the data, a deploy, a dependency, a config value. `git log` and `git diff` show code changes; new input files are the other usual suspect.

## 7. Fix the cause, then lock it in

Fix the root cause, not the symptom. Then add a test that would have caught it and a log line that would have made it obvious.

## When you're stuck

Time-box it. After 30 minutes, write down what you know, explain it out loud to a rubber duck, take a walk, or ask someone with your notes and minimal reproduction in hand.
