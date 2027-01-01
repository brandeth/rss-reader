import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    History,
    Rss,
    Search as SearchIcon,
    SearchX,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { BottomPanel } from '@/components/bottom-panel';
import { EmptyState } from '@/components/empty-state';
import { FeedItemList } from '@/components/feed-item-list';
import { LayoutSwitch } from '@/components/layout-switch';
import { SearchField } from '@/components/search-field';
import { Button } from '@/components/ui/button';
import { useRecentSearches } from '@/hooks/use-recent-searches';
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

/** Someone stays this long with the results of a search that they meant, and not while they still type it. */
const REMEMBER_AFTER_MS = 3000;

const selectClassName =
    'h-9 min-w-0 truncate rounded-md border border-input bg-background px-3 text-base shadow-xs max-md:w-full md:max-w-56 md:text-sm pointer-coarse:h-11';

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

function hasFeeds(sidebar: SidebarData | null): boolean {
    return (
        sidebar === null ||
        sidebar.uncategorized.feeds.length > 0 ||
        sidebar.categories.some((category) => category.feeds.length > 0)
    );
}

function nameOfScope(sidebar: SidebarData | null, scope: ItemScope): string {
    if (sidebar === null || scope.type === 'uncategorized') {
        return 'Uncategorized';
    }

    const options =
        scope.type === 'category'
            ? sidebar.categories.map(({ id, name }) => ({ id, name }))
            : [...sidebar.categories, sidebar.uncategorized].flatMap((group) =>
                  group.feeds.map(({ id, title }) => ({ id, name: title })),
              );

    return options.find(({ id }) => id === scope.id)?.name ?? 'One feed';
}

/** What had the focus is gone. The search field would open the keyboard of a phone again. */
function focusPage(): void {
    document.getElementById('main-content')?.focus({ preventScroll: true });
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
    const { recentSearches, remember, forget } = useRecentSearches(
        auth.user.id,
    );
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
                // The search stays in view on phones, so it can change from anywhere in the old results.
                onSuccess: () => window.scrollTo({ top: 0 }),
            },
        );

    const { text, changeText, searchFor, clearText, submitText, takeText } =
        useSearchText(search, (value) => show(value, scope, period));

    // Whoever opens the page wants to type, but someone who comes back to results continues in the list.
    useEffect(() => {
        if (input.current?.value === '') {
            input.current.focus();
        }
    }, []);

    useEffect(() => {
        if (search === '' || total === 0) {
            return;
        }

        const timeout = window.setTimeout(
            () => remember(search),
            REMEMBER_AFTER_MS,
        );

        return () => window.clearTimeout(timeout);
    }, [search, total, remember]);

    if (!hasFeeds(sidebar)) {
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

    const scopeSelect = sidebar && (
        <ScopeSelect
            sidebar={sidebar}
            scope={scope}
            onChange={(value) => show(takeText(), value, period)}
        />
    );

    const periodSelect = (
        <select
            aria-label="Published"
            value={period ?? ''}
            onChange={(event) =>
                show(
                    takeText(),
                    scope,
                    (event.target.value || null) as SearchPeriod | null,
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
    );

    return (
        <>
            <Head title={search === '' ? 'Search' : `Search: ${search}`} />
            <div className="mx-auto flex w-full max-w-page flex-1 flex-col">
                <div
                    data-search-bar
                    className="flex items-center gap-2 px-4 max-md:sticky max-md:top-0 max-md:z-20 max-md:border-b max-md:bg-background max-md:py-2 md:flex-wrap md:gap-3 md:px-6 md:pt-4"
                >
                    <SearchField
                        ref={input}
                        label="Search articles"
                        text={text}
                        onChange={changeText}
                        onSubmit={submitText}
                        onClear={() => {
                            clearText();
                            input.current?.focus();
                        }}
                    />
                    <div className="flex gap-3 max-md:hidden">
                        {scopeSelect}
                        {periodSelect}
                    </div>
                    <div className="ml-auto max-md:hidden">
                        <LayoutSwitch />
                    </div>
                    <BottomPanel
                        title="Filters"
                        description="The results change right away."
                        trigger={
                            <Button
                                variant="outline"
                                size="icon"
                                aria-label="Filters"
                                className="size-11 shrink-0 md:hidden"
                            >
                                <SlidersHorizontal aria-hidden="true" />
                            </Button>
                        }
                    >
                        <div className="space-y-4">
                            {scopeSelect && (
                                <PanelField label="Search in">
                                    {scopeSelect}
                                </PanelField>
                            )}
                            <PanelField label="Published">
                                {periodSelect}
                            </PanelField>
                            <PanelField label="Layout">
                                <LayoutSwitch hasLabels />
                            </PanelField>
                        </div>
                    </BottomPanel>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-3 has-[>:only-child:empty]:hidden md:px-6">
                    <p
                        role="status"
                        className={
                            total > 0
                                ? 'text-sm text-muted-foreground'
                                : 'sr-only'
                        }
                    >
                        {/* The heading below shows this, but only a status is announced. */}
                        {search !== '' && total === 0 && 'No articles match'}
                        {total > 0 && (
                            <>
                                {total.toLocaleString('en')}{' '}
                                {total === 1 ? 'article' : 'articles'}
                                <span className="max-md:sr-only">
                                    {' '}
                                    {total === 1 ? 'matches' : 'match'} “
                                    {search}”
                                </span>
                            </>
                        )}
                    </p>
                    {scope.type !== 'all' && (
                        <FilterLabel
                            name={nameOfScope(sidebar, scope)}
                            onRemove={() =>
                                show(takeText(), everywhere, period)
                            }
                        />
                    )}
                    {period !== null && (
                        <FilterLabel
                            name={
                                periods.find(({ value }) => value === period)!
                                    .label
                            }
                            onRemove={() => show(takeText(), scope, null)}
                        />
                    )}
                </div>
                {search === '' && recentSearches.length > 0 ? (
                    <RecentSearches
                        searches={recentSearches}
                        onSelect={(value) => {
                            searchFor(value);
                            focusPage();
                        }}
                        onClear={() => {
                            forget();
                            focusPage();
                        }}
                    />
                ) : search === '' ? (
                    <EmptyState
                        icon={SearchIcon}
                        title="What are you looking for?"
                        description="Type a word from a title or description."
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
                    <div onClickCapture={() => remember(search)}>
                        <FeedItemList
                            key={`${scope.type} ${scope.id} ${period} ${search}`}
                            items={items.data}
                            layout={auth.user.layout}
                            query={{
                                list: 'search',
                                ...toQuery(search, scope, period),
                            }}
                        />
                    </div>
                )}
            </div>
        </>
    );
}

/** The control has the same name for screen readers. */
function PanelField({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-2">
            <p aria-hidden="true" className="text-sm font-medium">
                {label}
            </p>
            {children}
        </div>
    );
}

/**
 * A filter that is on, for phones, where the filters themselves are out of view.
 */
function FilterLabel({
    name,
    onRemove,
}: {
    name: string;
    onRemove: () => void;
}) {
    return (
        <Button
            variant="outline"
            size="sm"
            aria-label={`Remove filter: ${name}`}
            onClick={() => {
                onRemove();
                focusPage();
            }}
            className="max-w-full rounded-full md:hidden"
        >
            <span className="truncate">{name}</span>
            <X aria-hidden="true" />
        </Button>
    );
}

function RecentSearches({
    searches,
    onSelect,
    onClear,
}: {
    searches: string[];
    onSelect: (search: string) => void;
    onClear: () => void;
}) {
    return (
        <section aria-labelledby="recent-searches" className="pt-4 md:pt-6">
            <div className="flex items-center justify-between gap-3 px-4 md:px-6">
                <h2
                    id="recent-searches"
                    className="text-xs font-semibold tracking-widest text-selected-foreground uppercase"
                >
                    Recent searches
                </h2>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClear}
                    className="-mr-3"
                >
                    Clear
                    <span className="sr-only"> recent searches</span>
                </Button>
            </div>
            <ul role="list" className="divide-y border-b">
                {searches.map((search) => (
                    <li key={search}>
                        <button
                            type="button"
                            onClick={() => onSelect(search)}
                            className="flex min-h-12 w-full items-center gap-3 px-4 text-left -outline-offset-2! hover:bg-accent md:px-6"
                        >
                            <History
                                aria-hidden="true"
                                className="size-4 shrink-0 text-muted-foreground"
                            />
                            <span className="truncate">{search}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </section>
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

Search.layout = ({ search }: SearchPageProps) => ({
    title: 'Search',
    hasBanner: true,
    isBannerFolded: search !== '',
    summary: 'Find articles in your feeds',
});
