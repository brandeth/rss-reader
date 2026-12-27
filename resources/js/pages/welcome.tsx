import { Head, Link, usePage } from '@inertiajs/react';
import { BookOpen, CircleAlert, ListOrdered, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { FeedPreview } from '@/components/feed-preview';
import { SkipLink } from '@/components/skip-link';
import TextLink from '@/components/text-link';
import { TryAsGuest } from '@/components/try-as-guest';
import { Button } from '@/components/ui/button';
import { accessibility, dashboard, login, register } from '@/routes';
import type { PreviewArticle, StarterCategory } from '@/types';

const features = [
    {
        icon: ListOrdered,
        title: 'Every source, in date order',
        text: 'Articles from all your feeds in one list, newest first. Narrow it down to a category, a single feed or what you haven’t read.',
    },
    {
        icon: BookOpen,
        title: 'Read without the clutter',
        text: 'When a feed shares the full article, read it right here. Ads, trackers and share buttons are left out.',
    },
    {
        icon: Plus,
        title: 'Add any site you like',
        text: 'Paste the address of a website, and Frontpage finds its RSS or Atom feed for you.',
    },
    {
        icon: CircleAlert,
        title: 'Know when a feed breaks',
        text: 'See which feeds stopped updating, why, and when they are checked again. Nothing goes missing quietly.',
    },
];

function Actions({ children }: { children?: ReactNode }) {
    const { auth } = usePage().props;
    const buttonClass = 'h-12 px-6 text-base pointer-coarse:h-12';

    if (auth.user) {
        return (
            <div className="flex flex-wrap gap-3">
                <Button size="lg" className={buttonClass} asChild>
                    <Link href={dashboard()} prefetch>
                        Open your feeds
                    </Link>
                </Button>
                {auth.guestLifetime && (
                    <Button
                        size="lg"
                        variant="outline"
                        className={buttonClass}
                        asChild
                    >
                        <Link href={register()}>Sign up</Link>
                    </Button>
                )}
            </div>
        );
    }

    return (
        <div>
            <div className="flex flex-wrap gap-3">
                <TryAsGuest size="lg" className={buttonClass} />
                <Button
                    size="lg"
                    variant="outline"
                    className={buttonClass}
                    asChild
                >
                    <Link href={register()}>Sign up</Link>
                </Button>
            </div>
            {children}
        </div>
    );
}

export default function Welcome({
    articles,
    categories,
}: {
    articles: PreviewArticle[];
    categories: StarterCategory[];
}) {
    const { auth, name } = usePage().props;
    const feedCount = categories.reduce(
        (count, category) => count + category.feeds.length,
        0,
    );

    return (
        <>
            <Head title="Your front page for tech content">
                <meta
                    head-key="description"
                    name="description"
                    content="Follow the blogs, newsletters and changelogs you care about in one calm reading list. Try it without an account."
                />
            </Head>
            <SkipLink />

            <header className="mx-auto flex w-full max-w-page items-center justify-between gap-4 px-4 py-4 md:px-8">
                <p className="flex items-center gap-2 font-semibold">
                    <span className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                        <AppLogoIcon className="size-5 fill-current" />
                    </span>
                    {name}
                </p>
                <nav aria-label="Account" className="flex items-center gap-2">
                    {auth.user && !auth.guestLifetime ? (
                        <Button variant="ghost" asChild>
                            <Link href={dashboard()}>Your feeds</Link>
                        </Button>
                    ) : (
                        <Button variant="ghost" asChild>
                            <Link href={login()}>Log in</Link>
                        </Button>
                    )}
                </nav>
            </header>

            <main id="main-content" tabIndex={-1} className="outline-none">
                <div className="mx-auto max-w-page px-4 pt-10 pb-16 md:px-8 md:pt-20 md:pb-24">
                    <div className="grid gap-x-16 gap-y-4 lg:grid-cols-2">
                        <h1 className="text-2xl font-bold tracking-tight text-balance md:text-3xl">
                            Your personalized front page for tech content
                        </h1>
                        <div>
                            <p className="mb-8 max-w-xl text-base text-muted-foreground md:text-lg">
                                Follow the blogs, newsletters and changelogs you
                                care about in one calm list. Your sources, your
                                categories, your pace.
                            </p>
                            <Actions>
                                <p className="mt-3 text-sm text-muted-foreground">
                                    No account needed. You start with{' '}
                                    {feedCount} feeds, ready to read.
                                </p>
                            </Actions>
                        </div>
                    </div>
                    <div className="mt-12 md:mt-16">
                        <FeedPreview
                            articles={articles}
                            categories={categories}
                        />
                    </div>
                </div>

                <section
                    aria-labelledby="features"
                    className="border-t bg-sidebar"
                >
                    <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-20">
                        <h2
                            id="features"
                            className="max-w-2xl text-xl font-semibold tracking-tight text-balance"
                        >
                            A place for everything you want to read
                        </h2>
                        <ul
                            role="list"
                            className="mt-10 grid gap-x-12 gap-y-10 sm:grid-cols-2"
                        >
                            {features.map((feature) => (
                                <li key={feature.title} className="flex gap-4">
                                    <feature.icon
                                        aria-hidden="true"
                                        className="mt-0.5 size-6 shrink-0 text-primary"
                                    />
                                    <div>
                                        <h3 className="font-semibold">
                                            {feature.title}
                                        </h3>
                                        <p className="mt-1 max-w-md text-muted-foreground">
                                            {feature.text}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section aria-labelledby="starter-feeds" className="border-t">
                    <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-20">
                        <h2
                            id="starter-feeds"
                            className="text-xl font-semibold tracking-tight"
                        >
                            {feedCount} feeds to explore as a guest
                        </h2>
                        <p className="mt-2 max-w-2xl text-muted-foreground">
                            Keep the ones you like, remove the rest and add your
                            own.
                        </p>
                        <dl className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
                            {categories.map((category) => (
                                <div
                                    key={category.name}
                                    className="border-t-2 border-foreground pt-3"
                                >
                                    <dt className="font-semibold">
                                        {category.name}
                                    </dt>
                                    {category.feeds.map((feed) => (
                                        <dd
                                            key={feed}
                                            className="mt-2 text-sm text-muted-foreground"
                                        >
                                            {feed}
                                        </dd>
                                    ))}
                                </div>
                            ))}
                        </dl>
                    </div>
                </section>

                <section
                    aria-labelledby="start"
                    className="border-t bg-sidebar"
                >
                    <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-20">
                        <h2
                            id="start"
                            className="text-xl font-semibold tracking-tight"
                        >
                            Look around first, sign up when it’s useful
                        </h2>
                        <p className="mt-2 mb-8 max-w-2xl text-muted-foreground">
                            Guests can use everything. An account keeps your
                            feeds, categories and reading progress, on every
                            device. Sign up during a guest session and it all
                            comes with you.
                        </p>
                        <Actions />
                    </div>
                </section>
            </main>

            <footer className="border-t">
                <div className="mx-auto flex max-w-page flex-wrap justify-between gap-x-8 gap-y-3 px-4 py-8 text-sm text-muted-foreground md:px-8">
                    <p>
                        Articles belong to their publishers. {name} links to the
                        original of each one.
                    </p>
                    <TextLink href={accessibility()}>Accessibility</TextLink>
                </div>
            </footer>
        </>
    );
}
