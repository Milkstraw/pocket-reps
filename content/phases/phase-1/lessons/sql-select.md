---
id: p1-sql-select
phase: phase-1
topic: sql
title: Asking a table questions
minutes: 3
links:
  - { title: "SQLBolt: interactive SQL lessons", url: "https://sqlbolt.com/" }
relatedCards: [p1-sql-002, p1-sql-003, p1-sql-004]
---

A relational database stores data in tables. Imagine a `draws` table:

| id | loan_id | amount | status | requested_at |
| --- | --- | --- | --- | --- |
| 1 | 10 | 25000.00 | funded | 2027-01-04 |
| 2 | 10 | 18000.00 | approved | 2027-01-20 |
| 3 | 11 | 9500.00 | pending | 2027-01-22 |

SQL lets you ask it questions.

## Pick columns and filter rows

```sql
SELECT id, amount
FROM draws
WHERE status = 'pending';
```

`SELECT` chooses columns, `FROM` names the table, `WHERE` filters rows. Text values go in single quotes.

Combine conditions with `AND` and `OR`:

```sql
SELECT * FROM draws
WHERE status = 'approved' AND amount > 10000;
```

## Sort and limit

```sql
SELECT * FROM draws
ORDER BY requested_at DESC
LIMIT 10;
```

The ten newest requests.

## Summarize

```sql
SELECT status, COUNT(*) AS n, SUM(amount) AS total
FROM draws
GROUP BY status;
```

One row per status, with a count and a total. Filter groups with `HAVING`, not `WHERE`:

```sql
... GROUP BY status HAVING COUNT(*) > 5;
```

## Missing values

`NULL` means unknown. Comparisons with it are never true, so `funded_at = NULL` finds nothing. Use `funded_at IS NULL`.

## Practice

The fastest way to learn SQL is to type it. SQLBolt runs queries in your browser, one concept per lesson.
