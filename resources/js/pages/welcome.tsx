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
import { prepareSceneChange } from '@/hooks/use-scene-change';
import { SkipLink } from '@/components/skip-link';
import TextLink from '@/components/text-link';
import { ThemeSwitch } from '@/components/theme-switch';
import { TryAsGuest } from '@/components/try-as-guest';
import { Button } from '@/components/ui/button';
import { useHeaderVisibility } from '@/hooks/use-header-visibility';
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
    'max-w-3xl poster-[2.75rem] text-balance md:poster-[3.75rem]';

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

function Actions() {
    const { auth } = usePage().props;
    const buttonClass = 'h-13 px-7 text-lg font-bold pointer-coarse:h-13';
    const linkClass =
        'h-13 px-2 text-lg font-bold text-foreground underline decoration-2 underline-offset-[6px] hover:decoration-4 pointer-coarse:h-13';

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
                        variant="link"
                        className={linkClass}
                        asChild
                    >
                        <Link href={register()}>Sign up</Link>
                    </Button>
                )}
            </div>
        );
    }

    return (
        <div className="flex flex-wrap gap-3">
            <TryAsGuest size="lg" className={buttonClass} />
            <Button size="lg" variant="link" className={linkClass} asChild>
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
    const header = useHeaderVisibility();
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
            <div className="landing overflow-x-clip bg-background font-park">
                {/* It sticks out of view, just above the screen, so it scrolls away with the page and slides in from there. */}
                <header
                    className={cn(
                        'sticky -top-24 z-40 -mb-px border-b border-transparent transition-[top,border-color] duration-300',
                        header.visibility !== 'top' && 'bg-background',
                        header.visibility === 'shown' && 'top-0 border-border',
                        // In place before the browser looks for the focus, which would move the page otherwise.
                        !header.hasFocus &&
                            'has-focus-visible:top-0 has-focus-visible:transition-none',
                    )}
                    {...header.focusHandlers}
                >
                    <div className="mx-auto flex w-full max-w-page items-center gap-2 px-4 py-4 sm:gap-4 md:px-8 md:py-6">
                        {/* The name wraps out of view when there is no room for it. */}
                        <p className="flex h-8 min-w-8 flex-wrap gap-x-2 overflow-hidden text-lg font-bold">
                            <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                                <AppLogoIcon className="size-5 fill-current" />
                            </span>
                            <span className="leading-8">{name}</span>
                        </p>
                        <nav
                            aria-label="Page sections"
                            className="ml-auto max-lg:hidden"
                        >
                            <SectionLinks className="flex gap-8 font-bold" />
                        </nav>
                        <nav
                            aria-label="Account"
                            className="flex shrink-0 items-center gap-0.5 max-lg:ml-auto sm:gap-2 lg:ml-6"
                        >
                            <ThemeSwitch
                                className="max-sm:w-9"
                                onPointerEnter={prepareSceneChange}
                                onFocus={prepareSceneChange}
                            />
                            {(!auth.user || auth.guestLifetime) && (
                                <>
                                    <Button
                                        variant="ghost"
                                        className="font-bold max-sm:px-2 sm:text-base"
                                        asChild
                                    >
                                        <Link href={login()}>Log in</Link>
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        className="text-base font-bold max-sm:hidden"
                                        asChild
                                    >
                                        <Link href={register()}>Sign up</Link>
                                    </Button>
                                </>
                            )}
                            {auth.user ? (
                                <Button
                                    className="font-bold max-sm:px-3 sm:text-base"
                                    asChild
                                >
                                    <Link href={dashboard()} prefetch>
                                        Your feeds
                                    </Link>
                                </Button>
                            ) : (
                                <TryAsGuest className="font-bold max-sm:px-3 sm:text-base" />
                            )}
                        </nav>
                    </div>
                </header>

                <main id="main-content" tabIndex={-1} className="outline-none">
                    <div className="@container">
                        {/* On large screens the text is in the sky, so the sky grows when the picture is too small for it. When the picture is too tall for the screen, it moves up behind the header. */}
                        <div className="relative overflow-hidden lg:-mt-(--lift) lg:h-[min(var(--full),max(100svh-5.25rem+var(--lift),36rem))] lg:[--full:calc(var(--sky)+54.6cqw)] lg:[--lift:clamp(0rem,var(--full)-100svh+5.25rem,4rem)] lg:[--sky:max(0rem,6rem-4.5cqw)]">
                            <div className="relative z-10 px-4 pt-6 text-center md:pt-10 lg:absolute lg:top-[calc(var(--lift)/2)] lg:left-[44.5%] lg:flex lg:h-[calc(var(--sky)+19.7cqw)] lg:w-[46cqw] lg:-translate-x-1/2 lg:flex-col lg:justify-center-safe lg:p-0">
                                <h1 className="sweep poster-[min(14.6cqw,6.5rem)] lg:poster-[7.3cqw]">
                                    <span className="block">
                                        The web you follow{' '}
                                    </span>
                                    <span className="block text-signal">
                                        on one front page
                                    </span>
                                </h1>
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
                            <p className="mt-4 mb-10 max-w-2xl text-muted-foreground">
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
                                            <h3 className="text-lg font-bold">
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
                                            className="poster-[4rem] text-signal"
                                        >
                                            {index + 1}
                                        </span>
                                        <h3 className="mt-3 text-lg font-bold">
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
                            <p className="mt-4 max-w-2xl text-muted-foreground">
                                Keep the ones you like, remove the rest and add
                                your own.
                            </p>
                            <dl className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
                                {categories.map((category) => (
                                    <div
                                        key={category.name}
                                        className="border-t-2 border-foreground pt-3"
                                    >
                                        <dt className="text-lg font-bold">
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
                                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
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
                                Look around first, sign&nbsp;up when it’s useful
                            </h2>
                            <p className="mt-4 mb-8 max-w-2xl text-muted-foreground">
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
                            <SectionLinks className="flex gap-x-6 lg:hidden" />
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
