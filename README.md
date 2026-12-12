# Pocket Reps

A flashcard and short-lesson app for an 18-month study plan toward a forward-deployed engineer role. It installs to an iPhone home screen, works offline, and is sized for 1-, 5-, and 15-minute gaps.

See [SPEC.md](SPEC.md) for the full design.

## Use it on an iPhone

1. Open the site in **Safari**.
2. Tap Share → **Add to Home Screen**.
3. Always open it from the home-screen icon.

**Storage note:** a home-screen web app on iPhone keeps its own storage, separate from Safari. Progress made in Safari won't show up in the installed app, and the other way around. Everything is stored on the device only, so export a backup now and then: **Settings → Export** saves `pocket-reps-backup-YYYY-MM-DD.json` through the share sheet (choose Save to Files). **Settings → Import** previews a backup and replaces this device's data with it. Backups hold your progress, your own cards, focus logs and check-ins. They leave out books (import those again) and the built-in content (it comes with the app). The home screen reminds you after 14 days without a backup.

## Sessions

| Button | Length | What you get |
| --- | --- | --- |
| Quick | ~1 min | Up to 5 due cards, no new cards |
| Break | ~5 min | Up to 20 cards: due first, then new |
| Deep | ~15 min | The next unread lesson, then its cards, then due and new cards (up to 50) |

New cards come from the current phase, 10 per day. Reviews are scheduled with FSRS (`ts-fsrs`), wrapped in `src/srs/scheduler.ts`.

## Books

**Books → Import a book or PDF** takes either a PDF with a real text layer or a book file made on a computer with `npm run book -- "path/to/book.pdf"`, which writes a cleaner `.pocketbook.json` next to the PDF (it skips title, contents, notes and index pages). The import reads the PDF on the phone, and turns it into short parts with your place saved. The book's text is stored on that device only. It never goes in this repo or on the website. Importing needs a connection once, to load the PDF reader. Study lessons can point at a book chapter with `book: { title, chapter }` in their frontmatter; the reader offers them at the end of that chapter.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest: scheduler, queues, day boundary, content validation
npm run build      # type-check and build to dist/
npm run icons      # regenerate PNG icons from scripts/icons.mjs
```

## Content

Cards and lessons live in `content/phases/<phase>/cards/*.json` and `lessons/*.md` (schemas in `src/content/schema.ts`). They load into IndexedDB on launch and re-sync automatically whenever any content file changes. Syncing never touches review history or cards you create in the app.

Every topic has starter content: 30+ cards and 2 lessons for the original starter topics, and 15+ cards and a lesson for the rest. Phases, dates, gates and optional topics are set in `content/manifest.json`.

`npm test` validates every card and lesson, checks ids are unique, and checks every `relatedCards` id exists. It also checks those starter amounts.

All content is original writing. Keep it free of real borrower data and company-confidential details: this repo is public.

## Stack

Vite, React, TypeScript, `vite-plugin-pwa`, Dexie (IndexedDB), `ts-fsrs`, `marked`. Styling is plain CSS in `src/styles/app.css`, following the AI Consulting Co. design system with an added dark mode. Hosted on Netlify.
