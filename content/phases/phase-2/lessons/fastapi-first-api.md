---
id: p2-fastapi-first
phase: phase-2
topic: fastapi
title: "Your first FastAPI service"
minutes: 5
links:
  - { title: "FastAPI Tutorial", url: "https://fastapi.tiangolo.com/tutorial/" }
relatedCards: [p2-fastapi-004, p2-fastapi-006, p2-fastapi-011]
---

FastAPI turns ordinary Python functions into an API. The trick is that it reads your **type hints** and does the boring work for you: parsing, validation, JSON, and docs.

## A draws API in 25 lines

```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()

class DrawIn(BaseModel):
    amount: float = Field(gt=0)
    description: str

class DrawOut(DrawIn):
    id: int
    loan_id: int
    status: str

DRAWS: list[DrawOut] = []   # stand-in for a database

@app.get("/loans/{loan_id}/draws", response_model=list[DrawOut])
def list_draws(loan_id: int, status: str | None = None):
    return [d for d in DRAWS if d.loan_id == loan_id and (status is None or d.status == status)]

@app.post("/loans/{loan_id}/draws", response_model=DrawOut, status_code=201)
def create_draw(loan_id: int, draw: DrawIn):
    if loan_id != 42:
        raise HTTPException(status_code=404, detail="Loan not found")
    new = DrawOut(id=len(DRAWS) + 1, loan_id=loan_id, status="pending", **draw.model_dump())
    DRAWS.append(new)
    return new
```

Run it with `fastapi dev main.py` and open `/docs`: you get a page where you can try both routes.

## What the hints do

- `loan_id: int` in the path: `/loans/abc` gets a 422 before your code runs.
- `status: str | None = None`: an optional query parameter, `?status=pending`.
- `draw: DrawIn`: the JSON body, validated. `Field(gt=0)` rejects a zero or negative amount.
- `response_model=DrawOut`: shapes the output and documents it.

## Keep rules out of routes

The route should be thin: read input, call a function, return the result. Put rules like "a draw can't exceed the remaining commitment" in a plain function. That's the function you test hardest, and pytest can call it directly.

## Test it

```python
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_rejects_zero_amount():
    r = client.post("/loans/42/draws", json={"amount": 0, "description": "x"})
    assert r.status_code == 422
```

Swap the list for a real database next. That's the databases-and-auth topic.
