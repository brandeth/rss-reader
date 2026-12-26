import { Head, Link, router, usePage } from '@inertiajs/react';
import { Bookmark, Search, SearchX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { FeedItemList } from '@/components/feed-item-list';
import { LayoutSwitch } from '@/components/layout-switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { dashboard, saved } from '@/routes';
import type { SavedPageProps, SavedSort } from '@/types';

const sorts = [
    { value: 'saved', label: 'Date saved' },
    { value: 'published', label: 'Date published' },
] as const;

const SEARCH_DELAY_MS = 300;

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
    const [text, setText] = useState(search);
    const input = useRef<HTMLInputElement>(null);
    const timeout = useRef<number | undefined>(undefined);
    const isEmpty = items.data.length === 0;

    useEffect(() => () => window.clearTimeout(timeout.current), []);

    const find = (value: string) => {
        window.clearTimeout(timeout.current);

        if (value.trim() === search) {
            return;
        }

        router.visit(listLink(sort, value.trim()), {
            only: ['search', 'total', 'items'],
            reset: ['items'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const changeText = (value: string) => {
        setText(value);
        window.clearTimeout(timeout.current);
        timeout.current = window.setTimeout(() => find(value), SEARCH_DELAY_MS);
    };

    const clear = () => {
        setText('');
        find('');
        input.current?.focus();
    };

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
            <div className="mx-auto flex w-full max-w-feed flex-1 flex-col">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-3 px-4 pt-4 sm:gap-x-4 md:px-6">
                    <form
                        role="search"
                        className="relative w-full sm:w-64"
                        onSubmit={(event) => {
                            event.preventDefault();
                            find(text);
                        }}
                    >
                        <Search
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                        />
                        <Input
                            ref={input}
                            type="search"
                            aria-label="Search saved articles"
                            placeholder="Search saved articles"
                            maxLength={100}
                            value={text}
                            onChange={(event) => changeText(event.target.value)}
                            className="pl-9"
                        />
                    </form>
                    <nav aria-label="Sort by" className="flex gap-1">
                        {sorts.map(({ value, label }) => (
                            <Button
                                key={value}
                                variant="ghost"
                                size="sm"
                                asChild
                                className="aria-[current=true]:bg-selected aria-[current=true]:text-selected-foreground max-sm:px-2"
                            >
                                <Link
                                    href={listLink(value, search)}
                                    preserveScroll
                                    aria-current={
                                        sort === value ? 'true' : undefined
                                    }
                                >
                                    {label}
                                </Link>
                            </Button>
                        ))}
                    </nav>
                    <div className="ml-auto">
                        <LayoutSwitch />
                    </div>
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
                        <Button variant="outline" onClick={clear}>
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
};
