import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import InputError from '@/components/input-error';
import { SkipLink } from '@/components/skip-link';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { create as importFeeds } from '@/routes/feed-import';
import { skip, store } from '@/routes/onboarding';
import { create } from '@/routes/subscriptions';
import type { Topic } from '@/types';

export default function Onboarding({ topics }: { topics: Topic[] }) {
    const { name } = usePage().props;
    const form = useForm<{ feeds: string[] }>({ feeds: [] });
    const chosen = new Set(form.data.feeds);

    const choose = (urls: string[], isChosen: boolean) => {
        form.clearErrors();
        form.setData((data) => ({
            feeds: isChosen
                ? [...new Set([...data.feeds, ...urls])]
                : data.feeds.filter((url) => !urls.includes(url)),
        }));
    };

    return (
        <>
            <Head title="Choose your first feeds" />
            <SkipLink />
            <header className="mx-auto flex w-full max-w-feed items-center gap-2 px-4 py-4 font-semibold md:px-8">
                <span className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                    <AppLogoIcon className="size-5 fill-current" />
                </span>
                {name}
            </header>
            <main
                id="main-content"
                tabIndex={-1}
                className="mx-auto w-full max-w-feed px-4 pt-8 outline-none md:px-8 md:pt-12"
            >
                <h1 className="text-2xl font-semibold tracking-tight">
                    What would you like to read?
                </h1>
                <p className="max-w-content pt-3 text-base text-muted-foreground">
                    Pick a topic to follow good sites about it. You can leave
                    out the ones you don’t want, and change everything later.
                </p>
                <p className="max-w-content pt-3 text-base text-muted-foreground">
                    Coming from another reader?{' '}
                    <TextLink href={importFeeds()}>Import your feeds</TextLink>
                </p>
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post(store.url());
                    }}
                >
                    <ul role="list" className="space-y-3 py-8">
                        {topics.map((topic) => (
                            <TopicChoice
                                key={topic.name}
                                topic={topic}
                                chosen={chosen}
                                onChoose={choose}
                            />
                        ))}
                    </ul>
                    <div className="sticky bottom-0 -mx-4 space-y-2 border-t bg-background px-4 py-4 md:-mx-8 md:px-8">
                        <InputError
                            role="alert"
                            message={
                                form.errors.feeds ??
                                Object.values(form.errors)[0]
                            }
                        />
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="submit"
                                size="lg"
                                disabled={form.processing}
                            >
                                {form.processing && <Spinner />}
                                {chosen.size === 0
                                    ? 'Start reading'
                                    : chosen.size === 1
                                      ? 'Follow 1 feed'
                                      : `Follow ${chosen.size} feeds`}
                            </Button>
                            <Button
                                variant="ghost"
                                size="lg"
                                asChild
                                className="max-sm:px-3"
                            >
                                <Link href={create()}>Add my own</Link>
                            </Button>
                            <Button
                                variant="ghost"
                                size="lg"
                                asChild
                                className="ml-auto max-sm:px-3"
                            >
                                <Link href={skip()} as="button">
                                    Skip
                                </Link>
                            </Button>
                        </div>
                    </div>
                </form>
            </main>
        </>
    );
}

function TopicChoice({
    topic,
    chosen,
    onChoose,
}: {
    topic: Topic;
    chosen: Set<string>;
    onChoose: (urls: string[], isChosen: boolean) => void;
}) {
    // Leaving out the last feed keeps the topic open, so that the checkbox in use does not disappear.
    const [isOpen, setIsOpen] = useState(false);
    const count = topic.feeds.filter((feed) => chosen.has(feed.url)).length;
    const id = `topic-${topic.name.toLowerCase().replaceAll(/[^a-z]+/g, '-')}`;

    const chooseTopic = (isChosen: boolean) => {
        setIsOpen(isChosen);
        onChoose(
            topic.feeds.map((feed) => feed.url),
            isChosen,
        );
    };

    return (
        <li
            className={cn(
                'rounded-lg border bg-card',
                count > 0 && 'border-primary',
            )}
        >
            <div className="relative flex gap-3 p-4">
                <Checkbox
                    id={id}
                    checked={
                        count === topic.feeds.length
                            ? true
                            : count > 0 && 'indeterminate'
                    }
                    onCheckedChange={(checked) => chooseTopic(checked === true)}
                    aria-describedby={isOpen ? undefined : `${id}-feeds`}
                    className="mt-1 scroll-mb-32"
                />
                <div className="min-w-0 space-y-1">
                    <h2 className="text-base font-semibold">
                        <label
                            htmlFor={id}
                            className="cursor-pointer after:absolute after:inset-0"
                        >
                            {topic.name}
                        </label>
                    </h2>
                    <p
                        id={`${id}-feeds`}
                        className="text-sm text-muted-foreground"
                    >
                        {isOpen
                            ? `${count} of ${topic.feeds.length} feeds`
                            : topic.feeds.map((feed) => feed.title).join(', ')}
                    </p>
                </div>
            </div>
            {isOpen && (
                <ul
                    role="list"
                    aria-label={`Feeds about ${topic.name}`}
                    className="grid gap-x-4 border-t px-4 py-2 sm:grid-cols-2"
                >
                    {topic.feeds.map((feed, index) => (
                        <li key={feed.url} className="relative flex gap-3 py-2">
                            <Checkbox
                                id={`${id}-${index}`}
                                checked={chosen.has(feed.url)}
                                onCheckedChange={(checked) =>
                                    onChoose([feed.url], checked === true)
                                }
                                aria-describedby={`${id}-${index}-about`}
                                className="mt-1 scroll-mb-32"
                            />
                            <div className="min-w-0">
                                <label
                                    htmlFor={`${id}-${index}`}
                                    className="cursor-pointer text-sm font-medium after:absolute after:inset-0"
                                >
                                    {feed.title}
                                </label>
                                <p
                                    id={`${id}-${index}-about`}
                                    className="text-sm text-muted-foreground"
                                >
                                    {feed.description}
                                </p>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </li>
    );
}
