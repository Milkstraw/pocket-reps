---
id: p1-sql-joins
phase: phase-1
topic: sql
title: "Joins: draws meet loans"
minutes: 4
relatedCards: [p1-sql-006, p1-sql-007, p1-sql-008]
---

Data is split across tables so each fact lives in one place. A `loans` table holds each loan once; `draws` points to its loan with a **foreign key**, `loan_id`. A **join** puts them back together.

## Inner join

```sql
SELECT d.id, d.amount, l.borrower_name
FROM draws d
JOIN loans l ON l.id = d.loan_id;
```

`d` and `l` are short aliases. `ON` says how rows match. An inner join keeps only rows with a match in both tables, so a draw with a bad `loan_id` silently disappears.

## Left join

To list **every loan**, including those with no draws yet:

```sql
SELECT l.id, COUNT(d.id) AS draw_count
FROM loans l
LEFT JOIN draws d ON d.loan_id = l.id
GROUP BY l.id;
```

Loans without draws still appear, with `NULL` in the draw columns and a count of 0.

## The WHERE trap

```sql
-- Drops loans with no funded draws:
FROM loans l LEFT JOIN draws d ON d.loan_id = l.id
WHERE d.status = 'funded'

-- Keeps them:
FROM loans l LEFT JOIN draws d ON d.loan_id = l.id AND d.status = 'funded'
```

A `WHERE` condition on the right-hand table throws away the `NULL` rows the left join kept. Put that condition in `ON`.

## Remaining balance per loan

```sql
SELECT l.id,
       l.commitment - COALESCE(SUM(d.amount), 0) AS remaining
FROM loans l
LEFT JOIN draws d ON d.loan_id = l.id AND d.status = 'funded'
GROUP BY l.id, l.commitment;
```

`COALESCE` turns the empty sum into 0. That one query is a real report you could build in Phase 1.

## Check your row counts

Joins can also **multiply** rows when a key matches more than once. If totals look too big, count rows before and after the join.
