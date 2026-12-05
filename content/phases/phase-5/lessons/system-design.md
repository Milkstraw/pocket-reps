---
id: p5-sd-walkthrough
phase: phase-5
topic: system-design
title: "System design: a draw-management walkthrough"
minutes: 6
links:
  - { title: "The System Design Primer", url: "https://github.com/donnemartin/system-design-primer" }
relatedCards: [p5-sd-001, p5-sd-005, p5-sd-008]
---

FDE interviews often ask you to design a system for a customer's problem. The interviewer wants to see your process and your judgment more than a perfect diagram. Here's one worked through.

## The prompt

*"Design a system for a construction lender to manage draw requests: borrowers submit draws with photos, inspectors verify work, and staff approve and fund."*

## 1. Ask, then assume out loud

- How many loans and draws? *Say 2,000 active loans, about 2 draws per loan a month.*
- Who uses it? *Borrowers, inspectors, staff.*
- What matters most? *Accuracy and an audit trail over raw speed.*

## 2. Estimate

48,000 draws a year, about 10 photos each at 3 MB: roughly 1.5 TB of photos a year. Traffic is small. **Storage and correctness** are the hard parts, not scale.

## 3. API sketch

```
POST /loans/{id}/draws          borrower submits
POST /draws/{id}/photos         upload (pre-signed URL to storage)
POST /draws/{id}/inspection     inspector reports
POST /draws/{id}/approve        staff decision
POST /draws/{id}/fund           money moves (idempotent)
GET  /loans/{id}/draws          status
```

## 4. Data and components

- **Postgres** for loans, draws, inspections and a ledger. Relational data with transactions.
- **Object storage** for photos; the database stores only their keys.
- A **queue and workers** for slow jobs: photo processing, notifications, AI summaries of inspection notes.
- An **audit log** on every state change.

## 5. Go deep on the risky part

Here that's **funding**. Prevent double payments with an idempotency key per funding action, checked in the same transaction that writes the ledger entry. Check the draw total against the remaining commitment in that transaction too.

## 6. Failures and trade-offs

- If the AI summary service is down, the queue retries and staff still see the raw notes.
- One database is fine at this scale; add a read replica if reporting queries slow things down.
- Say what you'd change at 100× scale, without building it now.

Talk through each step and check in: "Should I go deeper on funding or on photo uploads?"
