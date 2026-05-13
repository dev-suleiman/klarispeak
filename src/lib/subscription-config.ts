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

/**
 * Free-tier live video (Daily.co) guardrails: cap hosted sessions per rolling window
 * and cap scheduled duration so participant-minutes stay predictable vs Pro.
 * Pro and Coach: no session count cap; up to 15-minute slots (see create flow).
 */
export const FREE_LIVE_HOST_ROLLING_WINDOW_DAYS = 30;
/** Max hosted PresentationSession rows per presenter in the rolling window (all statuses count). */
export const FREE_LIVE_HOST_SESSIONS_CAP = 3;
/** Free hosts cannot schedule 15-minute slots (only Pro/Coach). */
export const FREE_LIVE_MAX_DURATION_MINUTES = 10;

/**
 * Pro presenters: max **new** hosted `PresentationSession` rows per rolling window
 * (same calendar window as {@link FREE_LIVE_HOST_ROLLING_WINDOW_DAYS}). Caps the
 * worst-case Daily.co bill while staying generous for normal hosts. **COACH** is
 * uncapped (`null` behavior in {@link getLiveHostingSummary}).
 * Tune up/down as your Daily invoice warrants.
 */
export const PRO_LIVE_HOST_SESSIONS_CAP = 80;
