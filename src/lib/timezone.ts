/**
 * Timezone utilities for session scheduling
 */

export const COMMON_TIMEZONES = [
    "UTC",
    "Africa/Accra", // Ghana
    "Africa/Lagos", // Nigeria
    "Africa/Cairo", // Egypt
    "Africa/Johannesburg",
    "Africa/Nairobi",
    "Europe/London",
    "Europe/Paris",
    "Europe/Berlin",
    "America/New_York",
    "America/Los_Angeles",
    "America/Chicago",
    "Asia/Dubai",
    "Asia/Bangkok",
    "Asia/Singapore",
    "Asia/Tokyo",
    "Asia/Hong_Kong",
    "Australia/Sydney",
] as const;

export function getTimezoneName(tz: string): string {
    const names: Record<string, string> = {
        "Africa/Accra": "Ghana",
        "Africa/Lagos": "Nigeria",
        "Africa/Cairo": "Egypt",
        "Africa/Johannesburg": "South Africa",
        "Africa/Nairobi": "Kenya",
        "Europe/London": "London",
        "Europe/Paris": "Paris",
        "Europe/Berlin": "Berlin",
        "America/New_York": "Eastern Time",
        "America/Los_Angeles": "Pacific Time",
        "America/Chicago": "Central Time",
        "Asia/Dubai": "Dubai",
        "Asia/Bangkok": "Bangkok",
        "Asia/Singapore": "Singapore",
        "Asia/Tokyo": "Tokyo",
        "Asia/Hong_Kong": "Hong Kong",
        "Australia/Sydney": "Sydney",
        UTC: "UTC",
    };
    return names[tz] || tz;
}

export function formatScheduledTime(date: Date, timezone: string): string {
    try {
        const formatter = new Intl.DateTimeFormat("en-US", {
            timeZone: timezone,
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
            month: "short",
            day: "numeric",
        });
        return formatter.format(date);
    } catch {
        return date.toLocaleString();
    }
}

export function getTimeUntilSession(scheduledAt: Date, timezone: string): string {
    const now = new Date();
    const diffMs = scheduledAt.getTime() - now.getTime();

    if (diffMs < 0) return "Already started";

    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 24) {
        const days = Math.floor(hours / 24);
        return `${days}d ${hours % 24}h`;
    }
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
}

/**
 * Get offset between two timezones in milliseconds
 */
export function getTimezoneOffset(tz1: string, tz2: string): number {
    const date = new Date();
    const formatter1 = new Intl.DateTimeFormat("en-US", { timeZone: tz1, hour12: false, hour: "2-digit", minute: "2-digit" });
    const formatter2 = new Intl.DateTimeFormat("en-US", { timeZone: tz2, hour12: false, hour: "2-digit", minute: "2-digit" });

    try {
        const [, tz1Offset] = formatter1.formatToParts(date).reduce(
            ([hour, min]: any[], part: any) => {
                if (part.type === "hour") hour = parseInt(part.value);
                if (part.type === "minute") min = parseInt(part.value);
                return [hour, min];
            },
            [0, 0]
        );

        const [, tz2Offset] = formatter2.formatToParts(date).reduce(
            ([hour, min]: any[], part: any) => {
                if (part.type === "hour") hour = parseInt(part.value);
                if (part.type === "minute") min = parseInt(part.value);
                return [hour, min];
            },
            [0, 0]
        );

        // Simplified offset calculation
        return (tz2Offset - tz1Offset) * 60 * 60 * 1000;
    } catch {
        return 0;
    }
}

/**
 * Check if a session start time has passed (accounting for user timezone)
 */
export function hasSessionStarted(scheduledAt: Date, timezone: string): boolean {
    const now = new Date();
    const diffMs = scheduledAt.getTime() - now.getTime();
    return diffMs < 0;
}
