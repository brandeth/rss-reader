import { Head, Link } from '@inertiajs/react';
import { Coffee, Compass, Newspaper } from 'lucide-react';
import { useRef } from 'react';
import { EmptyState } from '@/components/empty-state';
import {
    ItemMeta,
    ItemTitle,
    ReadHere,
    ReadToggle,
    SaveToggle,
    UnreadDot,
} from '@/components/feed-item-parts';
import { Button } from '@/components/ui/button';
import { useItemShortcuts } from '@/hooks/use-item-shortcuts';
import { useReturnToItem } from '@/hooks/use-return-to-item';
import { dashboard, digest, discover } from '@/routes';
import { show, uncategorized } from '@/routes/categories';
import type { DigestPageProps, DigestPeriod, DigestSection } from '@/types';

const periods = [
    { value: 'day', label: 'Today', description: 'the last 24 hours' },
    { value: 'week', label: 'This week', description: 'the last 7 days' },
] as const;

function periodLink(period: DigestPeriod) {
    return period === 'day' ? digest() : digest({ query: { period } });
}

function countArticles(count: number): string {
    return count === 1 ? '1 article' : `${count.toLocaleString('en')} articles`;
}

export default function Digest({
    period,
    followsFeeds,
    sections,
}: DigestPageProps) {
    if (!followsFeeds) {
        return (
            <>
                <Head title="Digest" />
                <EmptyState
                    icon={Compass}
                    title="Your digest starts with feeds"
                    description="Follow a few feeds, and a short selection of what they publish will be ready here every day."
                >
                    <Button asChild>
                        <Link href={discover()}>Browse suggestions</Link>
                    </Button>
                </EmptyState>
            </>
        );
    }

    return (
        <>
            <Head title="Digest" />
            <div className="mx-auto flex w-full max-w-content flex-1 flex-col pb-8">
                <nav
                    aria-label="Period"
                    className="flex gap-1 px-4 pt-4 md:px-6"
                >
                    {periods.map(({ value, label }) => (
                        <Button
                            key={value}
                            variant="ghost"
                            size="sm"
                            asChild
                            className="aria-[current=true]:bg-selected aria-[current=true]:text-selected-foreground"
                        >
                            <Link
                                href={periodLink(value)}
                                prefetch
                                aria-current={
                                    period === value ? 'true' : undefined
                                }
                            >
                                {label}
                            </Link>
                        </Button>
                    ))}
                </nav>
                {sections.length > 0 ? (
                    <Selection period={period} sections={sections} />
                ) : (
                    <NothingNew period={period} />
                )}
            </div>
        </>
    );
}

function Selection({
    period,
    sections,
}: Pick<DigestPageProps, 'period' | 'sections'>) {
    const list = useRef<HTMLDivElement>(null);
    const items = sections.flatMap((section) => section.items);
    const total = sections.reduce((sum, section) => sum + section.total, 0);
    const unread = items.filter((item) => !item.isRead).length;
    const { description } = periods.find(({ value }) => value === period)!;

    useReturnToItem(list);
    useItemShortcuts(list, items);

    return (
        <div ref={list}>
            <p className="px-4 pt-4 text-base text-muted-foreground md:px-6">
                {total > items.length
                    ? `Your feeds published ${countArticles(total)} in ${description}. Here are ${items.length} picks, shared between busy and quiet feeds.`
                    : `Your feeds published ${countArticles(total)} in ${description}. Here is everything.`}
            </p>
            {sections.map((section) => (
                <CategorySection
                    key={section.id ?? 'none'}
                    section={section}
                    period={period}
                />
            ))}
            <div className="space-y-4 px-4 pt-8 text-center">
                <p role="status" className="text-base">
                    {unread === 0
                        ? 'You’ve read the whole digest.'
                        : `That’s your digest. ${unread} of ${items.length} still unread.`}
                </p>
                <Button variant="outline" asChild>
                    <Link href={dashboard()}>See all items</Link>
                </Button>
            </div>
        </div>
    );
}

function CategorySection({
    section,
    period,
}: {
    section: DigestSection;
    period: DigestPeriod;
}) {
    return (
        <section aria-label={section.name} className="pt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b px-4 pb-2 md:px-6">
                <h2 className="text-lg font-semibold tracking-tight">
                    {section.name}
                </h2>
                {section.total > section.items.length && (
                    <p className="text-sm text-muted-foreground">
                        {section.items.length} of{' '}
                        {section.total.toLocaleString('en')} ·{' '}
                        <Link
                            href={
                                section.id === null
                                    ? uncategorized()
                                    : show(section.id)
                            }
                            className="inline-flex items-center font-medium text-primary hover:underline pointer-coarse:min-h-11"
                        >
                            See all
                            <span className="sr-only"> in {section.name}</span>
                        </Link>
                    </p>
                )}
            </div>
            <ul role="list" className="divide-y border-b">
                {section.items.map((item) => (
                    <li
                        key={item.id}
                        data-item={item.id}
                        tabIndex={-1}
                        className="scroll-my-16 -outline-offset-2!"
                    >
                        <article className="group relative flex gap-3 py-4 pr-2 pl-4 hover:bg-accent/50 md:pl-6">
                            <UnreadDot item={item} className="mt-1.5" />
                            <div className="min-w-0 flex-1 space-y-1">
                                <ItemMeta item={item} note={item.reason} />
                                <ItemTitle item={item} />
                                {item.summary && (
                                    <p className="line-clamp-2 text-sm break-words text-muted-foreground">
                                        {item.summary}
                                    </p>
                                )}
                                <ReadHere
                                    item={item}
                                    query={{
                                        list: 'digest',
                                        period:
                                            period === 'week'
                                                ? period
                                                : undefined,
                                    }}
                                />
                            </div>
                            <div className="flex shrink-0 flex-col">
                                <SaveToggle item={item} />
                                <ReadToggle item={item} />
                            </div>
                        </article>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function NothingNew({ period }: { period: DigestPeriod }) {
    if (period === 'day') {
        return (
            <EmptyState
                icon={Coffee}
                title="Nothing new today"
                description="Your feeds have been quiet for the last 24 hours. There may be something you missed earlier this week."
            >
                <Button asChild>
                    <Link href={periodLink('week')}>See this week</Link>
                </Button>
            </EmptyState>
        );
    }

    return (
        <EmptyState
            icon={Newspaper}
            title="A quiet week"
            description="Your feeds have not published anything in the last 7 days."
        >
            <Button variant="outline" asChild>
                <Link href={dashboard()}>See all items</Link>
            </Button>
        </EmptyState>
    );
}

Digest.layout = {
    title: 'Digest',
};
