import { Head, Link, router, useRemember } from '@inertiajs/react';
import {
    BrainCircuit,
    Check,
    Code,
    Cpu,
    ExternalLink,
    Layers,
    ListChecks,
    PenTool,
    Plus,
    SearchX,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { FeedTile } from '@/components/feed-tile';
import { SearchField } from '@/components/search-field';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { findSuggestedFeeds, followedUrls } from '@/lib/suggested-feeds';
import type { TopicMatch } from '@/lib/suggested-feeds';
import { store } from '@/routes/discover';
import { create, show } from '@/routes/subscriptions';
import type { SuggestedFeed, Topic } from '@/types';

const ALL_TOPICS = 'all';

const topicIcons: Record<string, LucideIcon> = {
    Frontend: Code,
    Design: PenTool,
    'Backend & DevOps': Layers,
    'General Tech': Cpu,
    'AI & ML': BrainCircuit,
};

export default function Discover({ topics }: { topics: Topic[] }) {
    const input = useRef<HTMLInputElement>(null);
    const [text, setText] = useState('');
    // Someone who opens a feed and goes back continues with the same choices.
    const [{ topic, isHiding }, setChoices] = useRemember<{
        topic: string | null;
        isHiding: boolean;
    }>({ topic: null, isHiding: true }, 'discover');
    // A feed that is followed from here stays in place, so that the other cards do not move.
    const [followedBefore, setFollowedBefore] = useState(() =>
        followedUrls(topics),
    );

    const hidden = isHiding ? followedBefore : new Set<string>();
    const matches = findSuggestedFeeds(topics, { text, topic, hidden });
    const count = matches.reduce((sum, match) => sum + match.feeds.length, 0);

    const setTopic = (value: string | null) =>
        setChoices((choices) => ({ ...choices, topic: value }));

    const setHiding = (value: boolean) => {
        setFollowedBefore(followedUrls(topics));
        setChoices((choices) => ({ ...choices, isHiding: value }));
    };

    return (
        <>
            <Head title="Discover" />
            <div className="flex w-full max-w-page flex-1 flex-col px-4 md:px-6">
                <div className="flex flex-col gap-4 border-b pt-6 pb-5">
                    <div className="flex gap-3">
                        <SearchField
                            ref={input}
                            label="Search suggested feeds"
                            text={text}
                            onChange={setText}
                            onSubmit={() => {}}
                            className="min-w-0 flex-1 **:data-[slot=input]:h-11 **:data-[slot=input]:bg-card md:**:data-[slot=input]:text-base"
                        />
                        <Button
                            asChild
                            className="h-11 shrink-0 max-sm:w-11 max-sm:px-0! sm:px-5!"
                        >
                            <Link href={create()}>
                                <Plus
                                    aria-hidden="true"
                                    className="sm:hidden"
                                />
                                <span className="max-sm:sr-only">
                                    Add by address
                                </span>
                            </Link>
                        </Button>
                    </div>
                    <div className="flex flex-col gap-x-6 gap-y-3 xl:flex-row xl:items-center xl:justify-between">
                        <TopicSwitch
                            topics={topics}
                            topic={topic}
                            onChange={setTopic}
                        />
                        <Switch
                            checked={isHiding}
                            onCheckedChange={setHiding}
                            className="self-start xl:self-auto"
                        >
                            Hide following
                        </Switch>
                    </div>
                </div>
                <p role="status" className="sr-only">
                    {count === 1 ? '1 feed shown' : `${count} feeds shown`}
                </p>
                {count > 0 ? (
                    <div className="space-y-10 py-6">
                        {matches.map((match) => (
                            <TopicSection key={match.name} topic={match} />
                        ))}
                    </div>
                ) : (
                    <NothingFound
                        topics={topics}
                        topic={topic}
                        text={text.trim()}
                        onShowFollowed={() => {
                            setHiding(false);
                            input.current?.focus();
                        }}
                        onShowAllTopics={() => {
                            setTopic(null);
                            input.current?.focus();
                        }}
                        onClear={() => {
                            setText('');
                            input.current?.focus();
                        }}
                    />
                )}
            </div>
        </>
    );
}

/**
 * On narrow screens the topics are in one row that scrolls sideways.
 */
function TopicSwitch({
    topics,
    topic,
    onChange,
}: {
    topics: Topic[];
    topic: string | null;
    onChange: (topic: string | null) => void;
}) {
    return (
        <ToggleGroup
            type="single"
            aria-label="Topic"
            value={topic ?? ALL_TOPICS}
            onValueChange={(value) =>
                value && onChange(value === ALL_TOPICS ? null : value)
            }
            className="-mx-4 [scrollbar-width:none] gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
        >
            {[ALL_TOPICS, ...topics.map(({ name }) => name)].map((value) => {
                const Icon = topicIcons[value];

                return (
                    <ToggleGroupItem
                        key={value}
                        value={value}
                        className="rounded-full border border-input bg-card px-4 shadow-none! first:rounded-l-full last:rounded-r-full hover:bg-accent hover:text-accent-foreground data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary-hover data-[state=on]:hover:text-primary-foreground forced-colors:data-[state=on]:outline-2 pointer-coarse:h-11"
                    >
                        {Icon && <Icon aria-hidden="true" />}
                        {value === ALL_TOPICS ? 'All topics' : value}
                    </ToggleGroupItem>
                );
            })}
        </ToggleGroup>
    );
}

function NothingFound({
    topics,
    topic,
    text,
    onShowFollowed,
    onShowAllTopics,
    onClear,
}: {
    topics: Topic[];
    topic: string | null;
    text: string;
    onShowFollowed: () => void;
    onShowAllTopics: () => void;
    onClear: () => void;
}) {
    if (findSuggestedFeeds(topics, { text, topic }).length > 0) {
        return (
            <EmptyState
                icon={ListChecks}
                title={
                    text === ''
                        ? `You follow every feed${topic === null ? '' : ` in ${topic}`}`
                        : `You already follow what matches “${text}”`
                }
                description="Feeds you follow are hidden here."
            >
                <Button onClick={onShowFollowed}>Show followed feeds</Button>
            </EmptyState>
        );
    }

    const isInOtherTopic = findSuggestedFeeds(topics, { text }).length > 0;

    return (
        <EmptyState
            icon={SearchX}
            title={`No feeds match “${text}”${isInOtherTopic ? ` in ${topic}` : ''}`}
            description={
                isInOtherTopic
                    ? 'There are matches in other topics.'
                    : 'Only suggested feeds are searched. You can add any other site by its address.'
            }
        >
            <div className="flex flex-wrap justify-center gap-2">
                {isInOtherTopic ? (
                    <Button onClick={onShowAllTopics}>Search all topics</Button>
                ) : (
                    <Button asChild>
                        <Link href={create()}>Add by address</Link>
                    </Button>
                )}
                <Button variant="outline" onClick={onClear}>
                    Clear search
                </Button>
            </div>
        </EmptyState>
    );
}

function TopicSection({ topic }: { topic: TopicMatch }) {
    const shown = topic.feeds.length;
    const missing = topic.feeds.filter((feed) => feed.subscriptionId === null);

    return (
        <section aria-label={topic.name}>
            <div className="flex items-center justify-between gap-4 pb-4">
                <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
                    <h2 className="font-display text-2xl">{topic.name}</h2>
                    <p className="text-sm text-muted-foreground">
                        {shown < topic.total && `${shown} of `}
                        {topic.total === 1 ? '1 feed' : `${topic.total} feeds`}
                    </p>
                </div>
                {shown > 1 && (
                    <FollowButton
                        feeds={missing}
                        label={
                            missing.length === shown
                                ? `Follow all ${shown}`
                                : `Follow ${missing.length} more`
                        }
                        followedLabel="Following all"
                        description={`in ${topic.name}`}
                    />
                )}
            </div>
            <ul
                role="list"
                className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-4"
            >
                {topic.feeds.map((feed) => (
                    <FeedCard key={feed.url} feed={feed} />
                ))}
            </ul>
        </section>
    );
}

function FeedCard({ feed }: { feed: SuggestedFeed }) {
    return (
        <li className="flex flex-col rounded-lg border bg-card px-4 pt-4 pb-3">
            <div className="flex flex-1 gap-4 pb-4">
                <FeedTile
                    key={feed.iconUrl}
                    title={feed.title}
                    url={feed.iconUrl}
                />
                <div className="min-w-0 space-y-0.5">
                    <h3 className="text-base font-semibold break-words">
                        {feed.subscriptionId === null ? (
                            feed.title
                        ) : (
                            <Link
                                href={show(feed.subscriptionId)}
                                className="hover:underline"
                            >
                                {feed.title}
                            </Link>
                        )}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                        {feed.description}
                    </p>
                </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t pt-3">
                <a
                    href={feed.siteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-w-0 items-center gap-2 rounded-sm text-sm text-primary hover:underline pointer-coarse:min-h-11"
                >
                    <ExternalLink
                        aria-hidden="true"
                        className="size-4 shrink-0"
                    />
                    <span className="truncate">
                        {new URL(feed.siteUrl).hostname.replace(/^www\./, '')}
                    </span>
                    <span className="sr-only"> (opens in new tab)</span>
                </a>
                <FollowButton
                    feeds={feed.subscriptionId === null ? [feed] : []}
                    label="Follow"
                    followedLabel="Following"
                    description={feed.title}
                />
            </div>
        </li>
    );
}

/**
 * The button stays in place when there is nothing left to follow, so that keyboard users keep their position.
 */
function FollowButton({
    feeds,
    label,
    followedLabel,
    description,
}: {
    feeds: SuggestedFeed[];
    label: string;
    followedLabel: string;
    description: string;
}) {
    const [isSaving, setIsSaving] = useState(false);
    const isFollowed = feeds.length === 0;

    const follow = () =>
        router.post(
            store.url(),
            { feeds: feeds.map((feed) => feed.url) },
            {
                async: true,
                preserveScroll: true,
                preserveState: true,
                only: ['topics', 'sidebar'],
                onStart: () => setIsSaving(true),
                onFinish: () => setIsSaving(false),
            },
        );

    return (
        <Button
            variant={isFollowed ? 'ghost' : 'outline'}
            size="sm"
            aria-disabled={isFollowed || isSaving}
            onClick={() => !isFollowed && !isSaving && follow()}
            className="shrink-0 not-aria-disabled:border-primary not-aria-disabled:text-primary aria-disabled:cursor-default aria-disabled:text-muted-foreground aria-disabled:hover:bg-transparent"
        >
            {isSaving ? (
                <Spinner />
            ) : isFollowed ? (
                <Check aria-hidden="true" />
            ) : (
                <Plus aria-hidden="true" />
            )}
            {isFollowed ? followedLabel : label}
            <span className="sr-only"> {description}</span>
        </Button>
    );
}

Discover.layout = {
    title: 'Discover',
    hasBanner: true,
    summary: 'Find new feeds to follow',
};
