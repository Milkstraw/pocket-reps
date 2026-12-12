---
id: p2-deploy-ship
phase: phase-2
topic: deployment
title: "Shipping it so someone can use it"
minutes: 5
links:
  - { title: "The Twelve-Factor App", url: "https://12factor.net/" }
  - { title: "Docker: Get started", url: "https://docs.docker.com/get-started/" }
relatedCards: [p2-deploy-003, p2-deploy-006, p2-deploy-011]
---

An app on your laptop helps one person. The Deploy for others gate asks for something harder: a deployed tool that **someone else uses every week**. Here's the shortest reliable path.

## Split it the easy way

- **Front end** (React, TypeScript): build to static files and put them on a static host like Netlify or Vercel. You get HTTPS, a CDN and a deploy on every push.
- **API** (FastAPI): run it on a platform that runs containers or Python apps for you.
- **Database and login**: a managed service such as Supabase, so backups and auth aren't your job.

Managed pieces mean fewer 2 a.m. surprises. You can learn to run servers yourself later; ship first.

## Config lives outside the code

```bash
# .env (never committed)
DATABASE_URL=postgresql://...
SUPABASE_URL=https://xyz.supabase.co
```

The host stores the real values. Your code reads `os.environ["DATABASE_URL"]`. Commit a `.env.example` with the names and no values, and put `.env` in `.gitignore`.

## Package the API

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["sh", "-c", "fastapi run main.py --port ${PORT:-8000}"]
```

The container runs the same everywhere, and it listens on whatever `PORT` the platform hands it.

## Let CI guard main

On every push, run lint, type checks and tests. Merge only when they pass. Then turn on automatic deploys from main, so shipping is just merging.

## When it breaks

1. **Roll back** to the last good deploy.
2. Read the logs and error alerts.
3. Fix it with a small change, and add a test that would have caught it.

## The part that isn't code

Pick one real person with one annoying weekly task. Maybe someone who looks up draw statuses by hand. Send them the preview link, watch them use it, and fix what confuses them. Their weekly use is half your gate.
