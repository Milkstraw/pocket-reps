---
id: p3-llm-how
phase: phase-3
topic: llm-fundamentals
title: "How LLMs work, just enough to build with them"
minutes: 5
links:
  - { title: "Anthropic: Build with Claude (docs)", url: "https://docs.anthropic.com/" }
  - { title: "Anthropic courses on GitHub", url: "https://github.com/anthropics/courses" }
relatedCards: [p3-llm-003, p3-llm-004, p3-llm-010]
---

You don't need the math to build reliable AI features. You need a working model of what's going on, so you can predict where things break.

## Next-token prediction

An LLM reads text as **tokens** (word pieces) and predicts the next one, again and again, until it stops. Training on huge amounts of writing makes that prediction good enough to answer, summarize, classify and write code.

Two consequences:

- It produces **plausible** text, not checked text. When it doesn't know, it may still sound sure. That's a **hallucination**.
- It knows what was in its training data, up to a cutoff. It has never seen your draw policy or last week's email.

## The context window is the model's whole world

Each call, the model sees only what you send: the system prompt, the conversation so far, and any documents you include, up to the **context window** limit. Nothing else.

So the main lever you control is **what goes in**:

- Put the actual policy text in the prompt, and the model can quote it.
- Leave it out, and the model will guess.

That's the idea behind RAG, the next topic but one.

## Every call starts fresh

The API is stateless. A chat "remembers" only because your app resends the history. Long conversations cost more and slow down, so trim what isn't needed.

## Cost and speed are about tokens

You pay for tokens in and tokens out. A 3,000-token policy pasted into every request adds up across a thousand emails a month. Measure it, and send only the sections that matter.

## Use code for what code is good at

Ask a model to add up forty draw amounts and it may slip. Have your code do the arithmetic and give the model the total. Let the model do language: reading the borrower's question, finding the relevant rule, drafting the reply.

## Handle data with care

Before sending borrower details to any model provider, know what your company has approved. Remove what the task doesn't need. A support draft rarely needs an account number.
