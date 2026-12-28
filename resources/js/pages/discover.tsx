import { Head, Link, router } from '@inertiajs/react';
import { Check, Plus } from 'lucide-react';
import { useState } from 'react';
import { FeedIcon } from '@/components/feed-icon';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/discover';
import { create, show } from '@/routes/subscriptions';
import type { SuggestedFeed, Topic } from '@/types';

export default function Discover({ topics }: { topics: Topic[] }) {
    return (
        <>
            <Head title="Discover" />
            <div className="mx-auto w-full max-w-page space-y-10 px-4 py-6 md:px-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="max-w-content text-base text-muted-foreground">
                        Looking for another site? Add it by its address.
                    </p>
                    <Button variant="outline" asChild>
                        <Link href={create()}>
                            <Plus aria-hidden="true" />
                            Add feed
                        </Link>
                    </Button>
                </div>
                {topics.map((topic) => (
                    <TopicSection key={topic.name} topic={topic} />
                ))}
            </div>
        </>
    );
}

function TopicSection({ topic }: { topic: Topic }) {
    const missing = topic.feeds.filter((feed) => feed.subscriptionId === null);

    return (
        <section aria-label={topic.name}>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                <h2 className="text-lg font-semibold tracking-tight">
                    {topic.name}
                </h2>
                <FollowButton
                    feeds={missing}
                    label={`Follow all ${topic.feeds.length}`}
                    followedLabel="Following all"
                    description={`in ${topic.name}`}
                    variant="ghost"
                />
            </div>
            <ul
                role="list"
                className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-3"
            >
                {topic.feeds.map((feed) => (
                    <li
                        key={feed.url}
                        className="flex items-start gap-3 rounded-lg border bg-card p-4"
                    >
                        <FeedIcon url={feed.iconUrl} className="mt-1" />
                        <div className="min-w-0 flex-1 space-y-1">
                            <h3 className="text-base font-medium break-words">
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
                        <FollowButton
                            feeds={feed.subscriptionId === null ? [feed] : []}
                            label="Follow"
                            followedLabel="Following"
                            description={feed.title}
                            variant="outline"
                        />
                    </li>
                ))}
            </ul>
        </section>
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
    variant,
}: {
    feeds: SuggestedFeed[];
    label: string;
    followedLabel: string;
    description: string;
    variant: 'outline' | 'ghost';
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
            variant={isFollowed ? 'ghost' : variant}
            size="sm"
            aria-disabled={isFollowed || isSaving}
            onClick={() => !isFollowed && !isSaving && follow()}
            className="shrink-0 aria-disabled:cursor-default aria-disabled:text-muted-foreground aria-disabled:hover:bg-transparent"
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
    summary: 'Sites worth following, by topic',
};
