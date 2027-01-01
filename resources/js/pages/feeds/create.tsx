import { Head, Link } from '@inertiajs/react';
import type { InertiaLinkProps } from '@inertiajs/react';
import { ChevronRight, Compass, FileUp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useRef } from 'react';
import { FoundFeed } from '@/components/found-feed';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { MAX_ADDRESS_LENGTH, useFeedLookup } from '@/hooks/use-feed-lookup';
import { discover } from '@/routes';
import { create as importFeeds } from '@/routes/feed-import';

export default function CreateFeed() {
    const input = useRef<HTMLInputElement>(null);
    const { text, host, found, error, isLooking, setText, find } =
        useFeedLookup();

    return (
        <>
            <Head title="Add feed" />
            <div className="mx-auto w-full max-w-page p-4 md:p-6">
                <div className="mx-auto w-full max-w-2xl md:py-4">
                    <form
                        className="grid gap-2"
                        onSubmit={(event) => {
                            event.preventDefault();
                            input.current?.focus();
                            find();
                        }}
                    >
                        <Label htmlFor="url">Website or feed address</Label>
                        <div className="flex gap-2">
                            <Input
                                ref={input}
                                id="url"
                                type="text"
                                inputMode="url"
                                enterKeyHint="search"
                                autoCapitalize="none"
                                autoComplete="off"
                                spellCheck={false}
                                required
                                maxLength={MAX_ADDRESS_LENGTH}
                                placeholder="css-tricks.com"
                                value={text}
                                onChange={(event) =>
                                    setText(event.target.value)
                                }
                                aria-invalid={error ? true : undefined}
                                aria-describedby="url-message"
                                className="h-11 min-w-0 flex-1 bg-card"
                            />
                            <Button
                                type="submit"
                                aria-disabled={isLooking}
                                className="h-11 shrink-0 px-5!"
                            >
                                Find
                                <span className="sr-only"> feed</span>
                            </Button>
                        </div>
                        <div
                            id="url-message"
                            role="status"
                            className="min-w-0 text-sm break-words text-muted-foreground"
                        >
                            {error ? (
                                <div className="space-y-1">
                                    <InputError message={error} />
                                    <p>
                                        Check the address, paste the address of
                                        the feed itself, or{' '}
                                        <TextLink href={discover()}>
                                            browse suggestions
                                        </TextLink>
                                        .
                                    </p>
                                </div>
                            ) : isLooking ? (
                                <p className="flex items-center gap-2">
                                    <Spinner aria-hidden="true" />
                                    Looking for a feed
                                    {host !== null && ` at ${host}`}…
                                </p>
                            ) : found ? (
                                <p>Found “{found.title}”.</p>
                            ) : (
                                <p>
                                    Enter any website, and Cove finds its feed.
                                </p>
                            )}
                        </div>
                    </form>
                    {found ? (
                        <FoundFeed key={found.url} feed={found} />
                    ) : (
                        <section
                            aria-labelledby="other-ways"
                            className="mt-10 space-y-3"
                        >
                            <h2
                                id="other-ways"
                                className="text-base font-semibold"
                            >
                                Other ways to add feeds
                            </h2>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <OtherWay
                                    icon={Compass}
                                    title="Browse suggestions"
                                    description="Pick feeds by topic, and preview them first."
                                    href={discover()}
                                />
                                <OtherWay
                                    icon={FileUp}
                                    title="Import your feeds"
                                    description="Bring them from another reader as an OPML file."
                                    href={importFeeds()}
                                />
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </>
    );
}

function OtherWay({
    icon: Icon,
    title,
    description,
    href,
}: {
    icon: LucideIcon;
    title: string;
    description: string;
    href: NonNullable<InertiaLinkProps['href']>;
}) {
    return (
        <Link
            href={href}
            className="flex items-center gap-3 rounded-lg border bg-card p-4 transition-colors hover:bg-accent/40"
        >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-selected text-selected-foreground">
                <Icon aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{title}</span>
                <span className="block text-sm text-muted-foreground">
                    {description}
                </span>
            </span>
            <ChevronRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground"
            />
        </Link>
    );
}

CreateFeed.layout = { title: 'Add feed' };
