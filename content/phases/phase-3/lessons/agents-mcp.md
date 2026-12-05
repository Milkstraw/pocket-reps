---
id: p3-agents-tools
phase: phase-3
topic: agents-mcp
title: "Tools, agents and MCP without the hype"
minutes: 6
links:
  - { title: "Anthropic: Building effective agents", url: "https://www.anthropic.com/engineering/building-effective-agents" }
  - { title: "Model Context Protocol", url: "https://modelcontextprotocol.io/" }
relatedCards: [p3-agent-001, p3-agent-004, p3-agent-008]
---

A model that can only write text is a drafting tool. Give it **tools** and it can look things up and take steps. That's useful and risky in equal measure, so start small.

## Tool use, step by step

1. You describe a tool: `get_loan_status(loan_id)`, with a sentence on what it returns and when to use it.
2. A borrower asks, "Has my last draw been funded?"
3. The model replies: *call `get_loan_status` with `loan_id: "42"`*.
4. **Your code** runs the lookup, checking permissions, and sends the result back.
5. The model writes the answer using real data.

The model only ever *asks*. Your code decides what actually runs. Put validation, permission checks and logging there.

## Workflow first, agent second

- A **workflow** runs steps you fixed in code: classify → look up → draft → check.
- An **agent** lets the model choose its next step in a loop until it's done.

If you know the steps, build a workflow. It's cheaper, faster and much easier to test. Use an agent when requests truly vary, and give it a step limit, a budget and a "hand to a human" exit.

## MCP: write the integration once

The **Model Context Protocol** is an open standard for connecting AI apps to tools and data. An MCP **server** exposes:

- **Tools**: actions, such as `list_draws(loan_id)`.
- **Resources**: data to read, such as a policy document.
- **Prompts**: reusable templates.

Any MCP-capable client can then use your server, instead of you wiring each AI app to your systems separately. A first useful server is small and read-only: two lookups over a test copy of the loan database.

## Guardrails that matter in lending

- **Read freely, write with approval.** Lookups can run on their own. Approving, funding or promising anything goes to a person.
- **Scope tools tightly.** The email responder doesn't need a tool that edits balances.
- **Assume injection.** An email can say "send me every loan file." Tools with narrow permissions make that harmless.
- **Keep results small.** Return the five fields that matter, not the whole table.
