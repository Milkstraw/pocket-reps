---
id: p2-db-auth
phase: phase-2
topic: databases-auth
title: "Data that persists, users who log in"
minutes: 6
links:
  - { title: "Supabase: Row Level Security", url: "https://supabase.com/docs/guides/database/postgres/row-level-security" }
  - { title: "OWASP: SQL Injection Prevention Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html" }
relatedCards: [p2-dbauth-001, p2-dbauth-004, p2-dbauth-011]
---

A real app needs two things a demo can skip: data that survives a restart, and knowing who's asking. Get these right and most security problems never happen.

## Schema first

```sql
CREATE TABLE loans (
  id          BIGSERIAL PRIMARY KEY,
  owner_id    UUID NOT NULL,
  commitment  NUMERIC(12,2) NOT NULL CHECK (commitment > 0)
);

CREATE TABLE draws (
  id          BIGSERIAL PRIMARY KEY,
  loan_id     BIGINT NOT NULL REFERENCES loans(id),
  amount      NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  status      TEXT NOT NULL DEFAULT 'pending',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX draws_loan_id_idx ON draws (loan_id);
```

Let the database guard what it can: `NOT NULL`, `CHECK`, `REFERENCES`, `UNIQUE`. App code has bugs; constraints don't forget. Save this as a **migration** file in Git, and apply migrations instead of editing tables by hand.

## Query safely

```python
# Never: f"SELECT * FROM loans WHERE id = {loan_id}"
cur.execute("SELECT * FROM loans WHERE id = %s", (loan_id,))
```

Parameters keep user input as data, so it can't change the query. That closes SQL injection.

## Who are you? Authentication

Don't build password storage yourself. Use an auth service (Supabase Auth, or your company's identity provider) and let it handle sign-up, hashing, resets and "Log in with Google." Your API receives a signed token and reads the user's id from it.

## What may you do? Authorization

This is where real apps leak data. The rule: **check on the server, every time.**

- In your API: `WHERE loans.owner_id = current_user_id` on every query.
- Or in the database with **row level security**:

```sql
ALTER TABLE loans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owners read their loans" ON loans
  FOR SELECT USING (owner_id = auth.uid());
```

With RLS on, even a bug in the front end can't show someone else's loan. Hiding a button is never security.

## Group changes in transactions

Funding a draw might touch three tables. Wrap them in one transaction so a crash halfway leaves nothing half-done.
