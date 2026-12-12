# Pocket Reps — Spec

A gamified flashcard and reading app for Wil's FDE study plan. It installs to the iPhone home screen, works offline, and is sized for the pocket moments that used to go to phone games: 1, 5, and 15 minutes.

Hand this whole file to Claude Code. Build in the order of the milestones at the bottom, and stop for review after each one.

**Decisions (Dec 4, 2026):**

- **Style:** use the "AI Consulting Co." design system (Claude artifact), adapted for light and dark mode.
- **Pacing:** build milestones 1–3 in one go so the app is usable for the Warm-up starting Dec 7, then stop for review. After that, one milestone at a time.
- **Hosting:** public GitHub repo plus a new Netlify site, both set up by Claude Code. Public means content must stay free of company or borrower data.
- **Existing cards:** none. No Anki import.

---

## 1. Goals

1. **Replace phone games.** Opening the app and finishing a session must take less effort than opening a game. One tap from the home screen to the first card.
2. **Follow the study plan.** All content is organized by the plan's phases and topics, and the app always knows which phase is current.
3. **Make it fun to come back.** XP, levels, streaks, combos, badges, and a "boss quiz" at the end of each phase.
4. **Teach real retention.** Spaced repetition schedules reviews, so cards come back right before they'd be forgotten.
5. **Capture new learning fast.** Adding a card from a focused study session takes under 20 seconds.

## 2. Non-goals for v1

- No accounts, backend, or server. Everything runs and stores on the device.
- No push notifications.
- No in-app AI card generation (see v2 ideas).
- No multi-device sync (export and import covers backups).

## 3. Platform and stack

| Concern | Choice | Why |
| --- | --- | --- |
| App type | Progressive Web App (PWA) | Installs to the iPhone home screen through Safari's "Add to Home Screen," with no App Store |
| Build | Vite + React + TypeScript | Fast; TypeScript matches Phase 2 of the plan, so the code doubles as study material |
| Offline and install | `vite-plugin-pwa` (service worker + web manifest) | Precaches all app files and content so it works with no signal |
| Storage | IndexedDB through Dexie | Durable on-device storage for progress, reviews, and user-made cards |
| Spaced repetition | `ts-fsrs` (FSRS algorithm) | Modern, well-tested scheduler; wrap it in one module so it can be swapped |
| Styling | Plain CSS with CSS variables, or Tailwind | Claude Code's choice; must support light and dark mode |
| Tests | Vitest | Cover the scheduler wrapper, XP math, streak logic, and content loading |
| Hosting | Netlify, as a new site connected to a new GitHub repo | Wil already deploys to Netlify |

**iPhone requirements:**

- Web manifest with `display: standalone`, name "Pocket Reps," theme color, and icons including a 180×180 `apple-touch-icon`.
- Respect safe-area insets (notch and home indicator).
- All tap targets at least 44×44 pt. All key actions reachable by thumb in the bottom half of the screen.
- Note in the README: a home-screen web app on iPhone keeps its own storage, separate from Safari. Always open the installed app, and use Export regularly for backups.

## 4. Content model

Content lives in the repo as files, so it's versioned in Git and easy to add to. It loads into IndexedDB on first launch and re-syncs by `id` when the content version changes. Syncing never overwrites a user's review history.

### 4.1 Folder layout

```
content/
  manifest.json            # content version, phase list, topic list
  phases/
    warm-up/
      cards/*.json
      lessons/*.md
    phase-1/
    phase-2/
    phase-3/
    phase-4/
    phase-5/
```

### 4.2 Phases and topics

| Phase id | Name | Plan dates | Topics |
| --- | --- | --- | --- |
| `warm-up` | Prove it | Dec 2026–Jan 2027 | Python fundamentals, Testing with pytest, LLM fundamentals, Prompting, Evals, Discovery interviews, Measuring impact, Case-study writing, Internal pitch and business cases, Learning habits, What an FDE does, Getting people to adopt tools, Made to Stick (optional) |
| `phase-1` | Build depth | Feb–Apr 2027 | Read this code, SQL, Git, Shell, Debugging and logging, RAG, Agents, tool use, and MCP, Adoption and change |
| `phase-2` | Deploy for others | May–Aug 2027 | Practical coding, HTTP and REST APIs, Deployment; optional: TypeScript, FastAPI, Databases and auth, AWS basics |
| `phase-3` | Search | Sep–Dec 2027 | The FDE job search, Customer-scenario interviews |
| `phase-4` | Second wave | 2028 | System design, Practical coding: interview level, Defend your code |

The ids are fixed in code; names, dates, topics and gates live in `content/manifest.json`. A topic marked `"optional": true` is studied like any other but left out of the boss quiz, so it never blocks a phase. A topic slug can appear in two phases (Practical coding and Read this code do), each phase with its own cards. The `phase-5` id is unused.

### 4.3 Card schema (`cards/*.json`, an array per topic file)

```ts
type Card = {
  id: string;                 // stable, e.g. "p1-git-014"
  phase: PhaseId;
  topic: string;              // topic slug, e.g. "git"
  type: "basic" | "cloze" | "multiple-choice" | "type-answer";
  front: string;              // markdown allowed, including code blocks
  back: string;               // the answer plus a one- or two-sentence "why"
  choices?: string[];         // multiple-choice only, 3–4 options
  answer?: string;            // type-answer and multiple-choice: the exact correct answer
  difficulty: 1 | 2 | 3;      // used for XP and boss-quiz mixing
  source?: { title: string; url: string };   // where to read more
  userCreated?: boolean;      // true for cards Wil adds in the app
};
```

Card type guidance:

- **basic:** concept question, answer on the back. ("What does `git rebase` do differently from `git merge`?")
- **cloze:** a sentence with a blank, written as `{{c1::answer}}`.
- **multiple-choice:** best for comparisons and "which would you use" questions.
- **type-answer:** for commands and syntax worth memorizing exactly, like a SQL join or a Git command. Compare after trimming whitespace, case-insensitive, and show a diff when wrong.

### 4.4 Lesson schema (`lessons/*.md`)

Short reading material sized for pocket time, 2 to 6 minutes each.

```md
---
id: p1-git-basics
phase: phase-1
topic: git
title: Git in plain English
minutes: 4
links:
  - { title: "Missing Semester: Version Control", url: "https://missing.csail.mit.edu/" }
relatedCards: [p1-git-001, p1-git-002, p1-git-003]
---

Lesson body in markdown...
```

Each lesson ends with a "Make it stick" box listing 2 or 3 suggested cards, with a one-tap "Add these to my deck" button.

### 4.5 Starter content to generate

Claude Code writes the starter content as part of the build.

| Phase | Cards per topic | Lessons per topic |
| --- | --- | --- |
| Original starter topics (Learning habits, What an FDE does, Adoption, Made to Stick, Shell, Git, Python, pytest, SQL, Debugging) | 30–40 | 2 |
| Every other topic | 15 | 1 |

Content rules:

- **Original writing only.** Explain concepts in fresh words and link to sources for depth. Never copy passages from books, courses, or articles. Book-based cards (such as adoption ideas from *Made to Stick* or *Switch*) describe the general idea in original words and name the book as the source.
- **Accurate and current.** Where a fact could go stale (prices, tool versions, product names), leave it out or mark the card `difficulty: 1` with a `source` link so it's easy to check.
- **Mixed types.** Each topic has at least 3 of the 4 card types.
- **Real examples.** Use construction-lending and draws examples where they fit: a SQL card about joining draws to loans, a test case for a draw amount calculation. Never include real borrower data, company names other than public ones, or anything confidential, because the repo may be public.

## 5. Spaced repetition

- One module, `src/srs/scheduler.ts`, wraps `ts-fsrs`. Nothing else in the app imports `ts-fsrs` directly.
- Four answer buttons: **Again, Hard, Good, Easy.** Multiple-choice and type-answer cards map automatically: wrong is Again, right is Good, and the user can bump a right answer to Easy.
- New cards per day: default 10, set in Settings. New cards come from the current phase first, then from finished phases.
- Review queue: all due cards from any phase, oldest-due first.
- Store every review as a log row `{cardId, rating, reviewedAt, elapsedMs}` for stats and to rebuild state if needed.

## 6. Sessions (the core loop)

The home screen offers three session buttons sized to the study plan's pocket-time menu:

| Button | Length | Contents |
| --- | --- | --- |
| **Quick** | ~1 min | 5 due cards, no new cards |
| **Break** | ~5 min | Up to 20 cards: due first, then new |
| **Deep** | ~15 min | Up to 50 cards, or a lesson followed by its related cards |

Session behavior:

- Starts immediately on tap, with no loading screen and no setup questions.
- One card per screen. Tap or swipe to reveal; answer buttons sit in the bottom third.
- If the queue runs out early, end with a celebration screen instead of padding with extra cards.
- Leaving mid-session saves progress; partial sessions still count.
- The summary screen shows XP earned, accuracy, best combo, streak status, and one button: "Done."

## 7. Gamification

All values below live in one config file, `src/game/rules.ts`, so they're easy to tune.

### 7.1 XP

| Action | XP |
| --- | --- |
| Review a card (any rating) | 5 |
| Correct answer (Good or Easy) | +5 |
| Lesson read to the end | 25 |
| Card created in the app | 10 |
| Daily goal met | 50 |
| Focused study logged | 2 per minute, max 240 a day |
| Boss quiz passed | 500 |

**Combo:** 5 correct answers in a row gives a ×1.5 multiplier on card XP until the next miss. 15 in a row gives ×2. Show the combo counter with a small animation.

### 7.2 Levels and ranks

- Level thresholds: level *n* needs `100 × n^1.5` total XP, rounded to the nearest 10.
- Every 5 levels earns a rank title: Script Kid → Committer → Builder → Shipper → Integrator → Forward Deployed. Show the rank on the home screen.

### 7.3 Daily goal and streak

- Daily goal (set in Settings): default 10 cards reviewed **or** 1 lesson read. Shown as a progress ring on the home screen.
- Meeting the goal extends the streak. Days reset at 3:00 a.m. local time, so late-night study counts for the right day.
- **Streak freezes:** earn 1 for every 7-day streak, hold at most 2. A missed day automatically uses a freeze. The point is to keep the streak motivating without making a sick-kid day feel like failure.
- **Minimum-week mode:** a Settings toggle that halves the daily goal for 7 days. It matches the plan's guidance that busy weeks drop to the minimum rather than to zero.

### 7.4 Badges

Start with about 15, each with a name, icon, and one-line description. Examples:

- **First Rep:** finish your first session.
- **Pocket Pro:** 7 sessions started from the Quick button.
- **Week Warrior / Month Machine:** 7-day and 30-day streaks.
- **Combo Breaker:** a 25-answer combo.
- **Card Smith:** create 25 of your own cards.
- **Night Owl:** 10 focused sessions logged after 8 p.m.
- **Gatekeeper (one per phase):** pass that phase's boss quiz.
- **Shipped It (one per phase):** check off that phase's real-world gate (see 7.5).

### 7.5 Phase gates and boss quizzes

Each phase has two gates, mirroring the study plan:

1. **Boss quiz (in the app):** up to 20 app-graded cards (multiple choice, typed answer and cloze; never self-rated basic cards, and no "I was right" override) mixed across the phase's topics, weighted toward difficulty 2 and 3. Passing takes 80%. It skips optional topics. It unlocks once 70% of the phase's core (non-optional) cards have been reviewed at least once. Retakes allowed after 24 hours.
2. **Real-world gate (checked manually):** the shipped deliverable from the plan, as a checkbox with a short note field:

| Phase | Real-world gate |
| --- | --- |
| Prove it | Eval score published: the DrawDesk-Intake eval set with a tracked score, plus case study 1 drafted with before-data |
| Build depth | DrawDesk-Intake's core rebuilt in Python by hand, with pytest tests and explained line by line without AI, plus a read-only draws MCP server |
| Deploy for others | A deployed tool someone else uses weekly (the sales team, or a client outside lending), two case studies with before-and-after numbers, and timed practical coding done comfortably |
| Search | First FDE applications sent, with two or three case studies and an updated LinkedIn |
| Second wave | An FDE offer or a new internal title |

A phase counts as **cleared** when both gates are done, which earns a full-screen celebration and moves the current phase forward. Later phases are always browsable, so nothing is locked away; "current phase" only decides where new cards come from.

## 8. Screens

1. **Home:** rank and level bar, XP, streak flame with freeze count, daily goal ring, the three session buttons, current phase card with progress, and a "+ Card" button.
2. **Session:** card, reveal, answer buttons, combo counter, progress dots.
3. **Session summary:** XP, accuracy, best combo, badges earned.
4. **Library:** phases, then topics, then lessons and card lists. Each topic shows mastery: the percentage of cards with a stability above 21 days.
5. **Lesson reader:** clean reading view, estimated minutes, source links that open in the browser, and the "Make it stick" box at the end.
6. **Add card:** phase and topic default to the current ones. Type picker, front, back, and save. Keep it to 20 seconds of work.
7. **Focused time log:** start/stop timer or manual entry in minutes, with an optional note on what was studied. Shows this week's total against the plan's 3-hour floor and 5-hour target.
8. **Progress:** 12-week review heatmap, XP per week, accuracy by topic, badge shelf, phase gates.
9. **Weekly check-in (Sundays):** a banner on the home screen opens the plan's three check-in questions as a short form, saves the answers, and shows last week's focused hours.
10. **Settings:** daily goal, new cards per day, current phase (manual override), minimum-week mode, theme, sound on/off, haptics on/off, Export, Import, Reset.

## 9. Feel and polish

- Light haptic feedback (where supported) on reveal and on correct answers; a small confetti burst on level-up, badge, and phase clear.
- Short, optional sounds; off by default.
- Animations under 300 ms and never blocking input. Respect `prefers-reduced-motion`.
- Fast: home screen interactive in under 1 second on a recent iPhone, even offline.
- Accessible: real buttons, labels for screen readers, contrast that passes WCAG AA.

## 10. Data and backup

- **Export:** downloads one JSON file with user-created cards, review logs, card states, XP, streak, badges, gate check-offs, focused-time logs, and check-in answers. File name: `pocket-reps-backup-YYYY-MM-DD.json`.
- **Import:** validates the file, previews what it contains, then replaces local data after a confirmation.
- Show "Last backup: N days ago" in Settings, and a gentle reminder on the home screen after 14 days.
- Content updates never delete user-created cards or review history.

## 11. Project structure

```
src/
  app/            # routes and screens
  components/
  db/             # Dexie schema and migrations
  srs/            # scheduler wrapper around ts-fsrs
  game/           # rules.ts, XP, levels, streaks, badges, gates
  content/        # loader and sync from /content
  styles/
content/          # cards and lessons (see section 4)
public/           # icons, manifest assets
tests/
```

## 12. Testing

Vitest unit tests, at minimum:

- Scheduler wrapper: each rating produces a later due date than the previous review for Good and Easy, and Again re-queues within the session.
- XP: combo multipliers, the daily focused-time cap, level thresholds.
- Streak: goal met, missed day with and without a freeze, the 3 a.m. day boundary, minimum-week mode.
- Content: every card and lesson file validates against its schema; ids are unique; every `relatedCards` id exists.
- Export then import round-trips to identical data.

## 13. Milestones

Build in this order, stopping after each for a review on the phone:

1. **Skeleton:** Vite + React + TS + PWA plugin, manifest and icons, deploys to Netlify, installs to the iPhone home screen, opens offline.
2. **Content:** schemas, loader, IndexedDB sync, and the Warm-up and Phase 1 starter content.
3. **Core loop:** Quick, Break, and Deep sessions with FSRS scheduling and the session summary.
4. **Game layer:** XP, combos, levels and ranks, daily goal, streaks with freezes, badges.
5. **Library and lessons:** browsing, lesson reader, "Make it stick," Add card.
6. **Plan features:** focused-time log, weekly check-in, phase gates and boss quizzes, minimum-week mode.
7. **Progress, backup, polish:** progress screen, export and import, haptics, sounds, reduced motion, accessibility pass.
8. **Remaining content:** Phase 2–5 starter cards and lessons.

## 14. v2 ideas (don't build yet)

- **AI card generation:** paste notes or a URL and get suggested cards, through a Netlify Function that calls the Claude API so the key stays off the device.
- **Sync across devices** through Supabase.
- **Reminders:** web push for a daily nudge (home-screen web apps on recent iOS versions support it, but it needs a small server).
- **Audio mode:** cards read aloud for driving days, with spoken answers.
