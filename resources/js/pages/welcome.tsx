import { Head, Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    ChevronDown,
    CircleAlert,
    ListOrdered,
    Plus,
} from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { FeedPreview } from '@/components/feed-preview';
import { HeroScene } from '@/components/hero-scene';
import { SkipLink } from '@/components/skip-link';
import TextLink from '@/components/text-link';
import { TryAsGuest } from '@/components/try-as-guest';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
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

const steps = [
    {
        title: 'Start with good feeds',
        text: 'Open Frontpage as a guest and read right away, or sign up and choose the topics you care about.',
    },
    {
        title: 'Make it your own',
        text: 'Add any site by its address, sort feeds into categories, or import your list from another reader.',
    },
    {
        title: 'Read at your pace',
        text: 'Browse everything in one place, let the digest pick a few articles, and save the rest for later.',
    },
];

const questions = [
    {
        question: 'What is a feed?',
        answer: 'Many websites publish a list of their newest articles that apps can read, called an RSS or Atom feed. Frontpage checks the feeds you follow and brings the new articles to you.',
    },
    {
        question: 'Do I need an account?',
        answer: 'No. Guests can use everything. An account keeps your feeds and reading progress, and lets you use them on any device.',
    },
    {
        question: 'What happens to my guest session?',
        answer: 'It is deleted after a while without activity. Sign up before that, and your feeds, categories and reading progress move to your account.',
    },
    {
        question: 'Can I bring my feeds from another reader?',
        answer: 'Yes. Export them there as an OPML file, the format most feed readers use, and import it here. You can export your feeds from Frontpage the same way.',
    },
    {
        question: 'Can I read whole articles here?',
        answer: 'That depends on the site. Some feeds share the full article, others only a summary. There is always a link to the original.',
    },
];

const sections = [
    { href: '#features', title: 'Features' },
    { href: '#how-it-works', title: 'How it works' },
    { href: '#faq', title: 'FAQ' },
];

const headingClass =
    'max-w-2xl scroll-mt-8 font-display text-2xl tracking-tight text-balance md:text-3xl';

function SectionLinks({ className }: { className?: string }) {
    return (
        <ul role="list" className={className}>
            {sections.map((section) => (
                <li key={section.href}>
                    <a
                        href={section.href}
                        className="inline-flex min-h-9 items-center underline-offset-4 hover:underline pointer-coarse:min-h-11"
                    >
                        {section.title}
                    </a>
                </li>
            ))}
        </ul>
    );
}

function Actions({ className }: { className?: string }) {
    const { auth } = usePage().props;
    const buttonClass = 'h-12 px-6 text-base pointer-coarse:h-12';

    if (auth.user) {
        return (
            <div className={cn('flex flex-wrap gap-3', className)}>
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
        <div className={cn('flex flex-wrap gap-3', className)}>
            <TryAsGuest size="lg" className={buttonClass} />
            <Button size="lg" variant="outline" className={buttonClass} asChild>
                <Link href={register()}>Sign up</Link>
            </Button>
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
            <div className="landing overflow-x-clip bg-background">
                <header className="mx-auto flex w-full max-w-page items-center gap-4 px-4 py-4 md:px-8 md:py-6">
                    <p className="flex items-center gap-2 text-lg font-semibold tracking-tight">
                        <span className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                            <AppLogoIcon className="size-5 fill-current" />
                        </span>
                        {name}
                    </p>
                    <nav
                        aria-label="Page sections"
                        className="ml-auto max-md:hidden"
                    >
                        <SectionLinks className="flex gap-8 font-medium" />
                    </nav>
                    <nav
                        aria-label="Account"
                        className="flex items-center gap-2 max-md:ml-auto md:ml-6"
                    >
                        {auth.user && !auth.guestLifetime ? (
                            <Button asChild>
                                <Link href={dashboard()}>Your feeds</Link>
                            </Button>
                        ) : (
                            <>
                                <Button
                                    variant="ghost"
                                    className="text-base"
                                    asChild
                                >
                                    <Link href={login()}>Log in</Link>
                                </Button>
                                <Button
                                    className="text-base max-sm:hidden"
                                    asChild
                                >
                                    <Link href={register()}>Sign up</Link>
                                </Button>
                            </>
                        )}
                    </nav>
                </header>

                <main id="main-content" tabIndex={-1} className="outline-none">
                    <div className="@container">
                        {/* On large screens the text is in the sky, so the sky grows when the picture is too small for it. */}
                        <div className="relative overflow-hidden lg:h-[min(var(--sky)+54.6cqw,max(100svh-5.25rem,43rem))] lg:[--sky:max(0rem,20.5rem-19.7cqw)]">
                            <div className="relative z-10 px-4 pt-6 text-center md:pt-10 lg:absolute lg:top-0 lg:left-[45%] lg:flex lg:h-[calc(var(--sky)+19.7cqw)] lg:w-[44cqw] lg:-translate-x-1/2 lg:flex-col lg:justify-center-safe lg:p-0">
                                <p className="text-sm font-semibold tracking-widest text-signal uppercase">
                                    Personal feed reader
                                </p>
                                <h1 className="mt-3 font-display text-[clamp(2.25rem,1.5rem+3.2vw,3.25rem)] leading-[1.08] tracking-tight text-balance lg:text-[clamp(2.5rem,4cqw,6rem)]">
                                    The web you follow.{' '}
                                    <em className="block text-primary">
                                        On one front page.
                                    </em>
                                </h1>
                                <p className="mx-auto mt-4 mb-6 max-w-lg text-base text-balance text-muted-foreground xl:text-[1.125rem]">
                                    Follow the blogs, newsletters and changelogs
                                    you care about in one calm list.
                                    {!auth.user &&
                                        ' No account needed to try it.'}
                                </p>
                                <Actions className="justify-center" />
                            </div>
                            <HeroScene className="max-lg:mt-10 lg:absolute lg:inset-x-0 lg:top-(--sky)" />
                        </div>
                    </div>

                    <section
                        aria-labelledby="preview"
                        className="border-t bg-sidebar"
                    >
                        <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-20">
                            <h2 id="preview" className={headingClass}>
                                Today’s articles, already waiting
                            </h2>
                            <p className="mt-3 mb-10 max-w-2xl text-muted-foreground">
                                This is what Frontpage looks like, with recent
                                articles from the starter feeds.
                            </p>
                            <FeedPreview
                                articles={articles}
                                categories={categories}
                            />
                        </div>
                    </section>

                    <section aria-labelledby="features" className="border-t">
                        <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-20">
                            <h2 id="features" className={headingClass}>
                                A place for everything you want to read
                            </h2>
                            <ul
                                role="list"
                                className="mt-10 grid gap-x-12 gap-y-10 sm:grid-cols-2"
                            >
                                {features.map((feature) => (
                                    <li
                                        key={feature.title}
                                        className="flex gap-4"
                                    >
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

                    <section
                        aria-labelledby="how-it-works"
                        className="border-t bg-sidebar"
                    >
                        <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-20">
                            <h2 id="how-it-works" className={headingClass}>
                                Reading in three steps
                            </h2>
                            <ol
                                role="list"
                                className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-3"
                            >
                                {steps.map((step, index) => (
                                    <li key={step.title}>
                                        <span
                                            aria-hidden="true"
                                            className="font-display text-3xl text-signal"
                                        >
                                            {index + 1}
                                        </span>
                                        <h3 className="mt-3 font-semibold">
                                            {step.title}
                                        </h3>
                                        <p className="mt-1 text-muted-foreground">
                                            {step.text}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </section>

                    <section
                        aria-labelledby="starter-feeds"
                        className="border-t"
                    >
                        <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-20">
                            <h2 id="starter-feeds" className={headingClass}>
                                {feedCount} feeds to explore as a guest
                            </h2>
                            <p className="mt-2 max-w-2xl text-muted-foreground">
                                Keep the ones you like, remove the rest and add
                                your own.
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
                        aria-labelledby="faq"
                        className="border-t bg-sidebar"
                    >
                        <div className="mx-auto grid max-w-page gap-x-16 gap-y-8 px-4 py-16 md:px-8 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                            <h2 id="faq" className={headingClass}>
                                Questions and answers
                            </h2>
                            <div className="divide-y border-y">
                                {questions.map(({ question, answer }) => (
                                    <details key={question} className="group">
                                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                                            {question}
                                            <ChevronDown
                                                aria-hidden="true"
                                                className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                                            />
                                        </summary>
                                        <p className="max-w-2xl pb-5 text-muted-foreground">
                                            {answer}
                                        </p>
                                    </details>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section aria-labelledby="start" className="border-t">
                        <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-20">
                            <h2 id="start" className={headingClass}>
                                Look around first, sign up when it’s useful
                            </h2>
                            <p className="mt-2 mb-8 max-w-2xl text-muted-foreground">
                                Guests can use everything. An account keeps your
                                feeds, categories and reading progress, on every
                                device. Sign up during a guest session and it
                                all comes with you.
                            </p>
                            <Actions />
                        </div>
                    </section>
                </main>

                <footer className="border-t">
                    <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-8 text-sm text-muted-foreground md:px-8">
                        <p>
                            Articles belong to their publishers. {name} links to
                            the original of each one.
                        </p>
                        <nav
                            aria-label="Footer"
                            className="flex flex-wrap items-center gap-x-6"
                        >
                            <SectionLinks className="flex gap-x-6 md:hidden" />
                            <TextLink href={accessibility()}>
                                Accessibility
                            </TextLink>
                        </nav>
                    </div>
                </footer>
            </div>
        </>
    );
}
