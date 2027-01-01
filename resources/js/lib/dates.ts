const relativeUnits: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365 * 24 * 3600],
    ['month', 30 * 24 * 3600],
    ['week', 7 * 24 * 3600],
    ['day', 24 * 3600],
    ['hour', 3600],
    ['minute', 60],
];

const relativeFormat = new Intl.RelativeTimeFormat('en', {
    numeric: 'always',
    style: 'narrow',
});

const fullFormat = new Intl.DateTimeFormat('en', {
    dateStyle: 'full',
    timeStyle: 'short',
});

const shortFormat = new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
});

/**
 * Describe a past date as "2h ago". Dates in the future count as now, because
 * some feeds publish with a wrong clock.
 */
export function formatRelativeTime(date: string): string {
    const seconds = (Date.now() - new Date(date).getTime()) / 1000;
    const unit = relativeUnits.find(([, size]) => seconds >= size);

    return unit
        ? relativeFormat.format(-Math.floor(seconds / unit[1]), unit[0])
        : 'just now';
}

/**
 * Describe a date in the future as "in 2h".
 */
export function formatTimeUntil(date: string): string {
    const seconds = (new Date(date).getTime() - Date.now()) / 1000;
    const unit = relativeUnits.find(([, size]) => seconds >= size);

    return unit
        ? relativeFormat.format(Math.round(seconds / unit[1]), unit[0])
        : 'soon';
}

export function formatFullDate(date: string): string {
    return fullFormat.format(new Date(date));
}

export function formatShortDate(date: string): string {
    return shortFormat.format(new Date(date));
}

/**
 * Name the day of a date in the reader's own time zone.
 */
export function formatDay(date: string): string {
    const day = new Date(date);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (day >= today || day.toDateString() === today.toDateString()) {
        return 'Today';
    }

    if (day.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
    }

    return day.toLocaleDateString('en', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: day.getFullYear() === today.getFullYear() ? undefined : 'numeric',
    });
}
