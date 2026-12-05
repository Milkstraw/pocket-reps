// Every tunable game value lives here.
export const rules = {
  dayStartHour: 3, // days roll over at 3:00 a.m. local
  newCardsPerDay: 10, // ponytail: constant until the Settings screen (milestone 7) stores it
  session: {
    quick: { max: 5, newCards: false },
    break: { max: 20, newCards: true },
    deep: { max: 50, newCards: true },
  },
} as const
