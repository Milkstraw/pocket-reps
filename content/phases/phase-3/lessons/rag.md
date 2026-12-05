---
id: p3-rag-grounded
phase: phase-3
topic: rag
title: "RAG: answer from your own documents"
minutes: 5
links:
  - { title: "DeepLearning.AI short courses", url: "https://learn.deeplearning.ai/" }
  - { title: "pgvector on GitHub", url: "https://github.com/pgvector/pgvector" }
relatedCards: [p3-rag-002, p3-rag-004, p3-rag-006]
---

A model has never read your draw policy. RAG fixes that by finding the relevant passages and handing them to the model with the question. It's the backbone of the Phase 3 email responder.

## The pipeline

**Once, ahead of time (indexing):**

1. Collect the source documents: draw policy, inspection FAQ, funding timelines.
2. Split them into **chunks** of a few paragraphs, ideally on headings.
3. Turn each chunk into an **embedding**, a vector capturing its meaning.
4. Store the chunk text, its vector and metadata (document, section, effective date).

**On every question (answering):**

1. Embed the borrower's question.
2. Find the most similar chunks (top *k*), plus a keyword search for exact terms.
3. Put those chunks in the prompt, inside tags.
4. Ask the model to answer only from them, cite which chunk it used, and flag when they don't cover the question.

## Debug retrieval first

When an answer is wrong, print the chunks it was given:

- **Right chunk present, answer wrong** → a prompting problem.
- **Right chunk missing** → a retrieval problem: chunks too big or too small, a missing document, or a term only keyword search would catch.

Most RAG trouble is retrieval trouble.

## Keep it current

When a policy changes, re-chunk and re-embed that document and delete the old chunks. Otherwise the system will cite last year's rules with total confidence.

## Keep it simple at first

For a few hundred pages, Postgres with **pgvector** is plenty, and you may already have Postgres in Supabase. Add reranking or hybrid search when your evals show retrieval misses, not before.

## Not everything is a document

"What's the remaining balance on loan 42?" lives in a database. Answer it with a SQL query the model can call as a tool, not by searching text. That's the next topic: agents and tools.
