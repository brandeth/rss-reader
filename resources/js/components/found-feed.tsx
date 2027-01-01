import { Form, Link, usePage } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import SubscriptionController from '@/actions/App/Http/Controllers/SubscriptionController';
import { CategoryField } from '@/components/category-field';
import { FeedIntro, SiteLink } from '@/components/feed-intro';
import { HeadlineList } from '@/components/headline-list';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { show } from '@/routes/subscriptions';
import type { FoundFeed as Feed } from '@/types';

/**
 * The feed at an address that someone entered, with the choice to follow it.
 */
export function FoundFeed({
    feed,
    topic,
}: {
    feed: Feed;
    /** The topic of a feed that is also a suggestion, which is the usual category for it. */
    topic?: string;
}) {
    const categories = usePage().props.sidebar?.categories ?? [];

    return (
        <section
            aria-label="Feed found"
            className="mt-6 max-w-2xl rounded-lg border border-primary bg-card p-4"
        >
            <FeedIntro feed={feed} />
            <div className="border-t pt-3 pb-1">
                <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Latest headlines
                </h4>
                <HeadlineList headlines={feed.headlines} />
            </div>
            <div className="space-y-4 border-t pt-3">
                <SiteLink url={feed.siteUrl} />
                {feed.subscriptionId === null ? (
                    <Form
                        {...SubscriptionController.store.form()}
                        className="space-y-3"
                    >
                        {({ processing, errors }) => (
                            <>
                                <input
                                    type="hidden"
                                    name="url"
                                    value={feed.url}
                                />
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                    <div className="min-w-0 flex-1">
                                        <CategoryField
                                            categories={categories}
                                            defaultValue={
                                                categories.find(
                                                    ({ name }) =>
                                                        name === topic,
                                                )?.id
                                            }
                                            error={errors.category_id}
                                        />
                                    </div>
                                    <Button type="submit" disabled={processing}>
                                        {processing ? (
                                            <Spinner />
                                        ) : (
                                            <Plus aria-hidden="true" />
                                        )}
                                        Follow
                                        <span className="sr-only">
                                            {' '}
                                            {feed.title}
                                        </span>
                                    </Button>
                                </div>
                                <div role="alert">
                                    <InputError message={errors.url} />
                                </div>
                            </>
                        )}
                    </Form>
                ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm">You already follow this feed.</p>
                        <Button variant="outline" asChild>
                            <Link href={show(feed.subscriptionId)}>
                                Open feed
                            </Link>
                        </Button>
                    </div>
                )}
            </div>
        </section>
    );
}
