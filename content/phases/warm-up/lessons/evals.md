---
id: p3-evals-score
phase: warm-up
topic: evals
title: "Evals: turn \"seems good\" into a number"
minutes: 6
links:
  - { title: "Anthropic: Create strong empirical evaluations", url: "https://docs.anthropic.com/en/docs/test-and-evaluate/develop-tests" }
  - { title: "DeepLearning.AI short courses", url: "https://learn.deeplearning.ai/" }
relatedCards: [p3-eval-003, p3-eval-006, p3-eval-007]
---

Your first gate is **Eval score published**: the DrawDesk-Intake eval set with a tracked score. That number is what separates a demo from a system a team will trust.

## Build the set from real email

Collect 50 real borrower questions about draws, with personal details removed. For each, write down:

- the correct answer, according to policy;
- whether it needs a person (missing documents, disputes, anything off-policy).

Include the messy ones: two questions in one email, angry tone, a question the policy doesn't cover. Those are where systems fail.

## Grade with the cheapest reliable method

| Check | How |
| --- | --- |
| Valid JSON, required fields | Code |
| Under 150 words | Code |
| No promised funding date | Code (pattern match) plus a manual look |
| Answer matches policy | You, at first; a model grader once it agrees with you |
| NEEDS_HUMAN set correctly | Code, against your label |

Pass/fail checks are easier to apply consistently than 1–10 scores.

## A model as grader, carefully

A second model with a rubric can grade hundreds of replies. Before trusting it, grade 30 replies yourself and compare. If it disagrees with you often, fix the rubric or keep grading those by hand.

## Run it on every change

Prompt edit, new model, new chunking: run the suite. Then:

1. Compare the score with the last run.
2. **Read every case that flipped** from pass to fail. A gain of 2 points can hide one reply that promises money on Friday.
3. Record the score next to the prompt version in Git.

## Grow it from failures

Each time a specialist fixes a bad draft, add that email to the set. Over months the set becomes a map of every way the system has broken, and it stops those breaks coming back.

## Show the trend

A simple chart of score by week, next to "share of drafts sent without edits," is the evidence for that gate. It's also the core of your first case study.
