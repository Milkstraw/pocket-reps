// Every tunable game value lives here.
export const rules = {
  dayStartHour: 3, // days roll over at 3:00 a.m. local
  newCardsPerDay: 10, // ponytail: constant until the Settings screen (milestone 7) stores it
  session: {
    quick: { max: 5, newCards: false },
    break: { max: 20, newCards: true },
    deep: { max: 50, newCards: true },
  },
  xp: { review: 5, correct: 5, lesson: 25, cardCreated: 10, goal: 50 },
  /** Card XP multiplier by current combo, highest first. */
  combo: [{ at: 15, mult: 2 }, { at: 5, mult: 1.5 }],
  dailyGoal: { cards: 10, lessons: 1 }, // either one meets the goal
  freezes: { every: 7, max: 2 }, // earn one per 7-day streak, hold at most 2
  levelsPerRank: 5,
  ranks: ['Script Kid', 'Committer', 'Builder', 'Shipper', 'Integrator', 'Forward Deployed'],
} as const
