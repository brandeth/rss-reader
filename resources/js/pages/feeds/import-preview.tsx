import { Form, Head, Link } from '@inertiajs/react';
import FeedImportController from '@/actions/App/Http/Controllers/FeedImportController';
import { ImportSection } from '@/components/import-section';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { countFeeds } from '@/lib/feeds';
import { create } from '@/routes/feed-import';
import { index } from '@/routes/subscriptions';
import type { ListedFeed } from '@/types';

/**
 * Group feeds by category, in the order of the file. Feeds without a category come last.
 */
function byCategory(feeds: ListedFeed[]): [string, ListedFeed[]][] {
    const groups = new Map<string | null, ListedFeed[]>();

    for (const feed of feeds) {
        groups.set(feed.category, [...(groups.get(feed.category) ?? []), feed]);
    }

    const uncategorized = groups.get(null);
    groups.delete(null);

    return [
        ...(groups as Map<string, ListedFeed[]>),
        ...(uncategorized
            ? ([['Uncategorized', uncategorized]] as [string, ListedFeed[]][])
            : []),
    ];
}

export default function ImportPreview({
    feeds,
    room,
    maxFeeds,
}: {
    feeds: ListedFeed[];
    /** How many more feeds the user can follow. */
    room: number;
    maxFeeds: number;
}) {
    const invalid = feeds.filter((feed) => feed.problem !== null);
    const followed = feeds.filter((feed) => feed.isFollowed);
    const added = feeds.filter((feed) => !feed.isFollowed && !feed.problem);
    const hasRoom = added.length <= room;

    return (
        <>
            <Head title="Check your import" />
            <div className="mx-auto w-full max-w-feed space-y-8 p-4 md:p-6">
                <div className="space-y-4">
                    <div className="space-y-2">
                        <h2 className="text-lg font-semibold">
                            {added.length === 0
                                ? 'There is nothing new to add'
                                : `${countFeeds(added.length)} will be added`}
                        </h2>
                        <p className="max-w-content text-base text-muted-foreground">
                            {added.length === 0
                                ? 'You already follow every feed in this file that can be used.'
                                : 'Check the list, then import it. After that we’ll look for articles and tell you if a feed doesn’t work.'}
                        </p>
                    </div>
                    <Form {...FeedImportController.store.form()}>
                        {({ processing, errors }) => (
                            <div className="space-y-3">
                                <InputError
                                    role="alert"
                                    message={
                                        errors.import ??
                                        (hasRoom
                                            ? undefined
                                            : `You can follow up to ${maxFeeds} feeds, so there is room for ${room} more. Unfollow some, or import a smaller file.`)
                                    }
                                />
                                <div className="flex flex-wrap gap-2">
                                    {added.length > 0 && hasRoom && (
                                        <Button
                                            type="submit"
                                            disabled={processing}
                                        >
                                            {processing && <Spinner />}
                                            Import {countFeeds(added.length)}
                                        </Button>
                                    )}
                                    <Button variant="outline" asChild>
                                        <Link href={create()}>
                                            Choose another file
                                        </Link>
                                    </Button>
                                    <Button variant="ghost" asChild>
                                        <Link href={index()}>Cancel</Link>
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Form>
                </div>
                {byCategory(added).map(([category, categoryFeeds]) => (
                    <ImportSection
                        key={category}
                        title={category}
                        feeds={categoryFeeds}
                    />
                ))}
                <ImportSection
                    title="Already followed"
                    description="These stay as they are."
                    feeds={followed}
                />
                <ImportSection
                    title="Can’t be added"
                    description="These will be left out."
                    feeds={invalid}
                />
            </div>
        </>
    );
}

ImportPreview.layout = { title: 'Check your import' };
