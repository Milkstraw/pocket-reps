---
id: p1-read-drawdesk
phase: phase-1
topic: read-code
title: "Read this code: DrawDesk's draw math"
minutes: 5
links:
  - { title: "DrawDesk source", url: "https://github.com/Milkstraw/draw-desk/blob/main/index.html" }
relatedCards: [p1-read-001, p1-read-008, p1-read-019]
---

Reading code is a skill you can practise in a queue at the shop. The Read this code cards use short pieces of your own DrawDesk project, so they also prepare you to defend that code in an interview.

## The whole rule in one line

```js
const appr = Math.min(req,
  Math.max(0, Math.round(pct / 100 * budget) - prior))
```

For each budget line: approve the lesser of the request and what inspection supports. Inspection supports `pct%` of the line's budget, minus what earlier draws already paid, never below zero.

## Trace it with the sample loan

| Line | Budget | Prior | Request | Inspected | Approved |
| --- | --- | --- | --- | --- | --- |
| Framing | 46,000 | 23,000 | 23,000 | 100% | 23,000 |
| Roofing | 18,000 | 0 | 12,000 | 60% | 10,800 |
| Plumbing rough | 15,000 | 0 | 9,500 | 70% | 9,500 |
| Electrical rough | 14,000 | 0 | 4,000 | 25% | 3,500 |

Total approved is 46,800. After the 150 fee the wire is 46,650, and 100,200 of holdback remains (198,000 − 51,000 − 46,800).

## How to read a snippet fast

1. **Name the inputs and the output.** What comes in, what one value goes out?
2. **Run the happy path in your head** with round numbers.
3. **Find the guards.** `|| 0`, `|| {}` and `Math.max(0, …)` each exist because some input can be missing or negative. Ask what breaks without each one.
4. **Check what each percentage applies to.** Applying inspected % to the request instead of the budget is the classic slip, and DrawDesk's manual demo plants exactly that one.
