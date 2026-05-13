/** Rolling window for counting Pro-tier AI practice sessions (fair use). */
export const PRO_AI_ROLLING_WINDOW_DAYS = 30;

/**
 * Pro includes generous regular practice; beyond the cap, users buy packs or wait for the rolling window.
 * ~100 reports × ~$0.03 ≈ $3 variable vs $9–10 subscription — healthy margin.
 */
export const PRO_AI_MONTHLY_SOFT_CAP = 100;

/** Free tier: recent AI practice list in hub (older rows still exist in DB). */
export const FREE_AI_HISTORY_LIST_LIMIT = 10;

/** Pro / Coach: larger history list in AI practice hub. */
export const PRO_AI_HISTORY_LIST_LIMIT = 50;
