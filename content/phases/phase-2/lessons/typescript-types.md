---
id: p2-ts-types
phase: phase-2
topic: typescript
title: "TypeScript: types as a safety net"
minutes: 5
links:
  - { title: "TypeScript Handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html" }
relatedCards: [p2-ts-003, p2-ts-004, p2-ts-009]
---

JavaScript lets you pass anything anywhere and finds out at runtime. TypeScript adds a checker that reads your code and complains **before** it runs. The types are then stripped away, so the browser still gets plain JavaScript.

## Describe your data once

```ts
type Status = 'pending' | 'approved' | 'funded'

type Draw = {
  id: string
  loanId: string
  amount: number
  status: Status
  note?: string
}
```

Now every function that takes a `Draw` knows its shape. Misspell `amout` and the editor underlines it. Pass `'aproved'` as a status and it's an error, not a bug report three weeks later.

## Let inference do most of the work

You rarely need to annotate local variables:

```ts
const funded = draws.filter((d) => d.status === 'funded')   // Draw[]
const total = funded.reduce((sum, d) => sum + d.amount, 0)  // number
```

Annotate the **edges**: function parameters, return types, and data that comes in from outside.

## Narrowing

`note` might be missing, so TypeScript won't let you call `note.trim()` directly. Check first, and the type narrows inside the branch:

```ts
if (draw.note) {
  console.log(draw.note.trim())   // string here
}
```

The same works with `typeof`, `in`, and comparing a literal field like `status`.

## The boundary rule

Types vanish at runtime. When JSON comes back from an API, TypeScript simply trusts whatever type you claim it is. So:

1. Treat incoming data as `unknown`.
2. Check it (a schema library such as Zod, or plain `if` checks).
3. After that, the rest of the app can rely on the types.

## Turn on strict mode

Set `"strict": true` in `tsconfig.json`. It catches the classic bug of using something that might be `undefined`, and it stops values silently becoming `any`. Run `npx tsc --noEmit` in CI so type errors block a merge.
