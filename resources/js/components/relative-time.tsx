import { formatFullDate, formatRelativeTime } from '@/lib/dates';

export function RelativeTime({ date }: { date: string }) {
    return (
        <time
            dateTime={date}
            title={formatFullDate(date)}
            suppressHydrationWarning
        >
            {formatRelativeTime(date)}
        </time>
    );
}
