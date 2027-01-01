import { Head, Link, router, usePage } from '@inertiajs/react';
import { Bookmark, SearchX } from 'lucide-react';
import { useRef } from 'react';
import { EmptyState } from '@/components/empty-state';
import { FeedItemList } from '@/components/feed-item-list';
import { ListActions } from '@/components/list-actions';
import { PageBar, PageTabs } from '@/components/page-bar';
import { SearchField } from '@/components/search-field';
import { Button } from '@/components/ui/button';
import { useSearchText } from '@/hooks/use-search-text';
import { dashboard, saved } from '@/routes';
import type { SavedPageProps, SavedSort } from '@/types';

const sorts = [
    { value: 'saved', label: 'Date saved' },
    { value: 'published', label: 'Date published' },
] as const;

function listLink(sort: SavedSort, search: string) {
    return saved({
        query: {
            search: search || undefined,
            sort: sort === 'published' ? sort : undefined,
        },
    });
}

export default function Saved({ sort, search, total, items }: SavedPageProps) {
    const { layout } = usePage().props.auth.user;
    const input = useRef<HTMLInputElement>(null);
    const isEmpty = items.data.length === 0;

    const { text, changeText, clearText, submitText } = useSearchText(
        search,
        (value) =>
            router.visit(listLink(sort, value), {
                only: ['search', 'total', 'items'],
                reset: ['items'],
                preserveState: true,
                preserveScroll: true,
                replace: true,
            }),
    );

    if (isEmpty && search === '' && text === '') {
        return (
            <>
                <Head title="Saved" />
                <EmptyState
                    icon={Bookmark}
                    title="Nothing saved yet"
                    description="Use the bookmark button on any article to keep it here for later."
                >
                    <Button asChild>
                        <Link href={dashboard()}>Browse articles</Link>
                    </Button>
                </EmptyState>
            </>
        );
    }

    return (
        <>
            <Head title="Saved" />
            <PageBar title="Saved">
                <PageTabs
                    label="Sort by"
                    tabs={sorts.map(({ value, label }) => ({
                        label,
                        href: listLink(value, search),
                        isCurrent: sort === value,
                    }))}
                />
                <ListActions />
            </PageBar>
            <div className="mx-auto flex w-full max-w-page flex-1 flex-col">
                <div className="px-4 pt-4 md:px-6">
                    <SearchField
                        ref={input}
                        label="Search saved articles"
                        text={text}
                        onChange={changeText}
                        onSubmit={submitText}
                        className="sm:w-64"
                    />
                </div>
                <p
                    role="status"
                    className="px-4 pt-3 text-sm text-muted-foreground empty:hidden md:px-6"
                >
                    {search !== '' &&
                        !isEmpty &&
                        `${total.toLocaleString('en')} ${total === 1 ? 'article matches' : 'articles match'} “${search}”`}
                </p>
                {isEmpty ? (
                    <EmptyState
                        icon={SearchX}
                        title={`Nothing saved matches “${search}”`}
                        description="Check the spelling, or try fewer or different words."
                    >
                        <Button
                            variant="outline"
                            onClick={() => {
                                clearText();
                                input.current?.focus();
                            }}
                        >
                            Clear search
                        </Button>
                    </EmptyState>
                ) : (
                    <FeedItemList
                        key={`${sort} ${search}`}
                        items={items.data}
                        layout={layout}
                        query={{
                            list: 'saved',
                            sort: sort === 'published' ? sort : undefined,
                            search: search || undefined,
                        }}
                    />
                )}
            </div>
        </>
    );
}

Saved.layout = {
    title: 'Saved',
    hasBanner: true,
    summary: 'Articles you keep for later',
};
