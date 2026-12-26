export function NavCount({
    count,
    label = 'unread',
}: {
    count: number;
    label?: string;
}) {
    if (count === 0) {
        return null;
    }

    return (
        <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground tabular-nums">
            <span aria-hidden="true">{count > 99 ? '99+' : count}</span>
            <span className="sr-only">
                , {count} {label}
            </span>
        </span>
    );
}
