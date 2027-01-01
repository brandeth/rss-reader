import { Head, router, useHttp, useRemember } from '@inertiajs/react';
import {
    BrainCircuit,
    Check,
    ChevronRight,
    Code,
    Cpu,
    Layers,
    ListChecks,
    PenTool,
    Plus,
    SearchX,
    SlidersHorizontal,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { FeedHeadlines } from '@/components/feed-headlines';
import { FeedIntro } from '@/components/feed-intro';
import { FoundFeed } from '@/components/found-feed';
import InputError from '@/components/input-error';
import { SearchField } from '@/components/search-field';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { addressHost } from '@/lib/address';
import { cn } from '@/lib/utils';
import { findSuggestedFeeds, followedUrls } from '@/lib/suggested-feeds';
import type { TopicMatch } from '@/lib/suggested-feeds';
import { lookup, store } from '@/routes/discover';
import type { SuggestedFeed, Topic } from '@/types';

const ALL_TOPICS = 'all';
const MAX_ADDRESS_LENGTH = 768;

const topicIcons: Record<string, LucideIcon> = {
    Frontend: Code,
    Design: PenTool,
    'Backend & DevOps': Layers,
    'General Tech': Cpu,
    'AI & ML': BrainCircuit,
};

export default function Discover({ topics }: { topics: Topic[] }) {
    const input = useRef<HTMLInputElement>(null);
    const search = useHttp<{ url: string }, { feed: SuggestedFeed }>({
        url: '',
    });
    const text = search.data.url;
    const host = addressHost(text);
    const [found, setFound] = useState<SuggestedFeed | null>(null);
    const [needsAddress, setNeedsAddress] = useState(false);
    // Someone who opens a feed and goes back continues with the same choices.
    const [{ topic, isHiding }, setChoices] = useRemember<{
        topic: string | null;
        isHiding: boolean;
    }>({ topic: null, isHiding: true }, 'discover');
    // A feed that is followed from here stays in place, so that the other cards do not move.
    const [followedBefore, setFollowedBefore] = useState(() =>
        followedUrls(topics),
    );

    // An address is looked for in every topic, including the feeds that are already followed.
    const matches =
        host === null
            ? findSuggestedFeeds(topics, {
                  text,
                  topic,
                  hidden: isHiding ? followedBefore : undefined,
              })
            : findSuggestedFeeds(topics, {
                  text,
                  hidden: new Set(found ? [found.url] : []),
              });
    const count = matches.reduce((sum, match) => sum + match.feeds.length, 0);

    const setTopic = (value: string | null) =>
        setChoices((choices) => ({ ...choices, topic: value }));

    const setHiding = (value: boolean) => {
        setFollowedBefore(followedUrls(topics));
        setChoices((choices) => ({ ...choices, isHiding: value }));
    };

    const setText = (value: string) => {
        search.cancel();
        search.clearErrors();
        search.setData('url', value);
        setFound(null);
        setNeedsAddress(false);
    };

    const findFeed = () => {
        if (search.processing) {
            return;
        }

        setFound(null);
        search.clearErrors();

        if (host === null) {
            setNeedsAddress(true);
            input.current?.focus();

            return;
        }

        search
            .post(lookup.url(), {
                onSuccess: ({ feed }) => setFound(feed),
                onHttpException: ({ status }) =>
                    search.setError(
                        'url',
                        status === 429
                            ? 'You looked for many feeds in a short time. Wait a minute, then try again.'
                            : 'Something went wrong. Reload the page and try again.',
                    ),
                onNetworkError: () =>
                    search.setError(
                        'url',
                        'Cove could not be reached. Check your connection and try again.',
                    ),
            })
            // The callbacks above explain every problem, and a search that was cancelled needs no message.
            .catch(() => {});
    };

    return (
        <>
            <Head title="Discover" />
            <div className="mx-auto flex w-full max-w-page flex-1 flex-col px-4 md:px-6">
                <div className="flex flex-col gap-4 border-b pt-6 pb-5 md:gap-3 md:py-4">
                    <div className="flex gap-3">
                        <SearchField
                            ref={input}
                            label="Search feeds or paste a website address"
                            text={text}
                            onChange={setText}
                            onSubmit={findFeed}
                            maxLength={MAX_ADDRESS_LENGTH}
                            errorId={
                                search.errors.url ? 'search-message' : undefined
                            }
                            className="min-w-0 flex-1 **:data-[slot=input]:h-11 **:data-[slot=input]:bg-card md:**:data-[slot=input]:text-base"
                        />
                        <Button
                            aria-disabled={search.processing}
                            onClick={findFeed}
                            className="h-11 shrink-0 px-5! max-md:hidden"
                        >
                            Find feeds
                        </Button>
                        <FilterMenu isHiding={isHiding} onChange={setHiding} />
                    </div>
                    <div className="flex items-center justify-between gap-3 has-[>:first-child:empty]:hidden">
                        <div
                            id="search-message"
                            role="status"
                            className="min-w-0 text-sm break-words text-muted-foreground"
                        >
                            {search.errors.url ? (
                                <InputError message={search.errors.url} />
                            ) : search.processing ? (
                                <p className="flex items-center gap-2">
                                    <Spinner aria-hidden="true" />
                                    Looking for a feed at {host}…
                                </p>
                            ) : found ? (
                                <p>Found “{found.title}”.</p>
                            ) : needsAddress ? (
                                <p>
                                    To find a feed that is not listed here,
                                    enter the address of its website, such as
                                    example.com.
                                </p>
                            ) : (
                                host !== null && (
                                    <p>Ready to look for a feed at {host}.</p>
                                )
                            )}
                        </div>
                        {/* The list is filtered while someone types, so small screens only have this button for an address. */}
                        {host !== null && (
                            <Button
                                aria-disabled={search.processing}
                                onClick={findFeed}
                                className="h-11 shrink-0 px-5! md:hidden"
                            >
                                Find feed
                            </Button>
                        )}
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
                            className="self-start max-md:hidden xl:self-auto"
                        >
                            Hide following
                        </Switch>
                    </div>
                </div>
                <p role="status" className="sr-only">
                    {count === 1 ? '1 feed shown' : `${count} feeds shown`}
                </p>
                {found && (
                    <FoundFeed
                        key={found.url}
                        feed={found}
                        topic={
                            topics.find(({ feeds }) =>
                                feeds.some(({ url }) => url === found.url),
                            )?.name
                        }
                    />
                )}
                {count > 0 ? (
                    <div className="space-y-10 py-6 md:space-y-8 md:py-5">
                        {matches.map((match) => (
                            <TopicSection key={match.name} topic={match} />
                        ))}
                    </div>
                ) : host !== null ? null : (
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
 * Small screens have this menu instead of a switch, which needs a row of its own there.
 */
function FilterMenu({
    isHiding,
    onChange,
}: {
    isHiding: boolean;
    onChange: (isHiding: boolean) => void;
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    size="icon"
                    aria-label="Filter feeds"
                    className="size-11 shrink-0 md:hidden"
                >
                    <SlidersHorizontal aria-hidden="true" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="min-w-48 pointer-coarse:**:[[role^=menuitem]]:min-h-11"
            >
                <DropdownMenuCheckboxItem
                    checked={isHiding}
                    onCheckedChange={onChange}
                >
                    Hide following
                </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
        </DropdownMenu>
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
                    : 'Only suggested feeds are searched. To add any other site, paste its address above.'
            }
        >
            <div className="flex flex-wrap justify-center gap-2">
                {isInOtherTopic && (
                    <Button onClick={onShowAllTopics}>Search all topics</Button>
                )}
                <Button
                    variant={isInOtherTopic ? 'outline' : 'default'}
                    onClick={onClear}
                >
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
            <div className="flex items-center justify-between gap-4 pb-4 md:pb-3">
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
                        className="max-md:border-transparent! max-md:bg-transparent max-md:px-0! max-md:underline max-md:shadow-none max-md:aria-disabled:no-underline"
                    />
                )}
            </div>
            <ul
                role="list"
                className="max-md:divide-y max-md:overflow-hidden max-md:rounded-lg max-md:border max-md:bg-card md:grid md:grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] md:gap-4"
            >
                {topic.feeds.map((feed) => (
                    <FeedCard key={feed.url} feed={feed} />
                ))}
            </ul>
        </section>
    );
}

/**
 * A card, or a row that opens the preview on small screens.
 */
function FeedCard({ feed }: { feed: SuggestedFeed }) {
    const followButton = (
        <FollowButton
            feeds={feed.subscriptionId === null ? [feed] : []}
            label="Follow"
            followedLabel="Following"
            description={feed.title}
            className="relative z-10"
        />
    );

    return (
        <li className="relative flex max-md:items-center max-md:gap-3 max-md:p-3 md:flex-col md:rounded-lg md:border md:bg-card md:px-4 md:pt-4 md:pb-3">
            <FeedIntro
                feed={feed}
                hint={
                    <ChevronRight
                        aria-hidden="true"
                        className="ml-0.5 inline size-4 text-muted-foreground md:hidden"
                    />
                }
                className="min-w-0 max-md:items-center max-md:gap-3 max-md:pb-0"
            />
            <div className="flex shrink-0 items-center justify-between gap-3 md:border-t md:pt-3">
                <FeedHeadlines feed={feed}>{followButton}</FeedHeadlines>
                {followButton}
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
    className,
}: {
    feeds: SuggestedFeed[];
    label: string;
    followedLabel: string;
    description: string;
    className?: string;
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
            className={cn(
                'shrink-0 not-aria-disabled:border-primary not-aria-disabled:text-primary aria-disabled:cursor-default aria-disabled:text-muted-foreground aria-disabled:hover:bg-transparent',
                className,
            )}
        >
            {isSaving ? (
                <Spinner />
            ) : isFollowed ? (
                <Check aria-hidden="true" className="max-md:hidden" />
            ) : (
                <Plus aria-hidden="true" className="max-md:hidden" />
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
