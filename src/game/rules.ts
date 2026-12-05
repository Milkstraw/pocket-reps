// Every tunable game value lives here.
export const rules = {
  dayStartHour: 3, // days roll over at 3:00 a.m. local
  newCardsPerDay: 10, // default; the user changes it in Settings
  session: {
    quick: { max: 5, newCards: false },
    break: { max: 20, newCards: true },
    deep: { max: 50, newCards: true },
  },
  xp: { review: 5, correct: 5, lesson: 25, cardCreated: 10, goal: 50 },
  /** Card XP multiplier by current combo, highest first. */
  combo: [{ at: 15, mult: 2 }, { at: 5, mult: 1.5 }],
  dailyGoal: { cards: 10, lessons: 1 }, // either one meets the goal; cards is the default, set in Settings
  backupReminderDays: 14,
  freezes: { every: 7, max: 2 }, // earn one per 7-day streak, hold at most 2
  levelsPerRank: 5,
  focus: { xpPerMinute: 2, xpCapPerDay: 240, floorHours: 3, targetHours: 5, nightOwlHour: 20 },
  boss: { size: 20, passPct: 80, unlockPct: 70, retakeHours: 24, xp: 500 },
  minWeek: { days: 7, goalFactor: 0.5 }, // minimum-week mode halves the daily card goal for 7 days
  ranks: ['Script Kid', 'Committer', 'Builder', 'Shipper', 'Integrator', 'Forward Deployed'],
} as const
