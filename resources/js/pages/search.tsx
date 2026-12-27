import { Head, Link, router, usePage } from '@inertiajs/react';
import { Rss, Search as SearchIcon, SearchX } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { EmptyState } from '@/components/empty-state';
import { FeedItemList } from '@/components/feed-item-list';
import { LayoutSwitch } from '@/components/layout-switch';
import { SearchField } from '@/components/search-field';
import { Button } from '@/components/ui/button';
import { useSearchText } from '@/hooks/use-search-text';
import { discover, search as searchRoute } from '@/routes';
import type {
    ItemScope,
    SearchPageProps,
    SearchPeriod,
    SidebarData,
} from '@/types';

const periods: { value: SearchPeriod; label: string }[] = [
    { value: 'day', label: 'Past 24 hours' },
    { value: 'week', label: 'Past week' },
    { value: 'month', label: 'Past month' },
    { value: 'year', label: 'Past year' },
];

const selectClassName =
    'h-9 min-w-0 flex-1 truncate rounded-md border border-input bg-background px-3 text-base shadow-xs sm:max-w-56 sm:flex-none md:text-sm pointer-coarse:h-11';

const everywhere: ItemScope = { type: 'all', id: null };

function toQuery(
    search: string,
    scope: ItemScope,
    period: SearchPeriod | null,
) {
    return {
        id: scope.id ?? undefined,
        in: scope.type === 'all' ? undefined : scope.type,
        period: period ?? undefined,
        search: search || undefined,
    };
}

export default function Search({
    search,
    scope,
    period,
    total,
    items,
}: SearchPageProps) {
    const { auth, sidebar } = usePage().props;
    const input = useRef<HTMLInputElement>(null);
    const isFiltered = scope.type !== 'all' || period !== null;

    const show = (
        text: string,
        newScope: ItemScope,
        newPeriod: SearchPeriod | null,
    ) =>
        router.visit(
            searchRoute({ query: toQuery(text, newScope, newPeriod) }),
            {
                only: ['search', 'scope', 'period', 'total', 'items'],
                reset: ['items'],
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );

    const { text, changeText, clearText, submitText, takeText } = useSearchText(
        search,
        (value) => show(value, scope, period),
    );

    // Whoever opens the page wants to type, but someone who comes back to results continues in the list.
    useEffect(() => {
        if (input.current?.value === '') {
            input.current.focus();
        }
    }, []);

    const followsFeeds =
        sidebar === null ||
        sidebar.uncategorized.feeds.length > 0 ||
        sidebar.categories.some((category) => category.feeds.length > 0);

    if (!followsFeeds) {
        return (
            <>
                <Head title="Search" />
                <EmptyState
                    icon={Rss}
                    title="Nothing to search yet"
                    description="Follow a few feeds, and you can search all their articles here."
                >
                    <Button asChild>
                        <Link href={discover()}>Discover feeds</Link>
                    </Button>
                </EmptyState>
            </>
        );
    }

    return (
        <>
            <Head title={search === '' ? 'Search' : `Search: ${search}`} />
            <div className="mx-auto flex w-full max-w-feed flex-1 flex-col">
                <div className="flex flex-wrap items-center gap-3 px-4 pt-4 md:px-6">
                    <SearchField
                        ref={input}
                        label="Search articles"
                        text={text}
                        onChange={changeText}
                        onSubmit={submitText}
                    />
                    <div className="flex w-full gap-3 sm:w-auto">
                        {sidebar && (
                            <ScopeSelect
                                sidebar={sidebar}
                                scope={scope}
                                onChange={(value) =>
                                    show(takeText(), value, period)
                                }
                            />
                        )}
                        <select
                            aria-label="Published"
                            value={period ?? ''}
                            onChange={(event) =>
                                show(
                                    takeText(),
                                    scope,
                                    (event.target.value ||
                                        null) as SearchPeriod | null,
                                )
                            }
                            className={selectClassName}
                        >
                            <option value="">Any time</option>
                            {periods.map(({ value, label }) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="ml-auto">
                        <LayoutSwitch />
                    </div>
                </div>
                <p
                    role="status"
                    className="px-4 pt-3 text-sm text-muted-foreground empty:hidden md:px-6"
                >
                    {/* The heading below shows this, but only a status is announced. */}
                    {search !== '' && total === 0 && (
                        <span className="sr-only">No articles match</span>
                    )}
                    {total > 0 &&
                        `${total.toLocaleString('en')} ${total === 1 ? 'article matches' : 'articles match'} “${search}”`}
                </p>
                {search === '' ? (
                    <EmptyState
                        icon={SearchIcon}
                        title="Search your feeds"
                        description="Find articles by the words in their title or description."
                    />
                ) : total === 0 ? (
                    <EmptyState
                        icon={SearchX}
                        title={`No articles match “${search}”`}
                        description={
                            isFiltered
                                ? 'Check the spelling, try different words, or search all feeds and dates.'
                                : 'Check the spelling, or try fewer or different words.'
                        }
                    >
                        <div className="flex flex-wrap justify-center gap-2">
                            {isFiltered && (
                                <Button
                                    onClick={() =>
                                        show(takeText(), everywhere, null)
                                    }
                                >
                                    Search all feeds and dates
                                </Button>
                            )}
                            <Button
                                variant="outline"
                                onClick={() => {
                                    clearText();
                                    input.current?.focus();
                                }}
                            >
                                Clear search
                            </Button>
                        </div>
                    </EmptyState>
                ) : (
                    <FeedItemList
                        key={`${scope.type} ${scope.id} ${period} ${search}`}
                        items={items.data}
                        layout={auth.user.layout}
                        query={{
                            list: 'search',
                            ...toQuery(search, scope, period),
                        }}
                    />
                )}
            </div>
        </>
    );
}

/**
 * One choice for both categories and feeds, because a feed is always in one category.
 */
function ScopeSelect({
    sidebar,
    scope,
    onChange,
}: {
    sidebar: SidebarData;
    scope: ItemScope;
    onChange: (scope: ItemScope) => void;
}) {
    const groups = [
        ...sidebar.categories.map((category) => ({
            value: `category ${category.id}`,
            name: category.name,
            feeds: category.feeds,
        })),
        {
            value: 'uncategorized',
            name: 'Uncategorized',
            feeds: sidebar.uncategorized.feeds,
        },
    ].filter((group) => group.feeds.length > 0);

    return (
        <select
            aria-label="Search in"
            value={scope.id === null ? scope.type : `${scope.type} ${scope.id}`}
            onChange={(event) => {
                const [type, id] = event.target.value.split(' ');

                onChange({
                    type: type as ItemScope['type'],
                    id: id ? Number(id) : null,
                });
            }}
            className={selectClassName}
        >
            <option value="all">All feeds</option>
            {groups.map((group) => (
                <optgroup key={group.value} label={group.name}>
                    <option value={group.value}>All of {group.name}</option>
                    {group.feeds.map((feed) => (
                        <option key={feed.id} value={`feed ${feed.id}`}>
                            {feed.title}
                        </option>
                    ))}
                </optgroup>
            ))}
        </select>
    );
}

Search.layout = {
    title: 'Search',
};
