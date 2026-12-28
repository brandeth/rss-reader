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
            <span aria-hidden="true">{count.toLocaleString('en')}</span>
            <span className="sr-only">
                , {count.toLocaleString('en')} {label}
            </span>
        </span>
    );
}
