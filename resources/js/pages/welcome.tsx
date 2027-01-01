import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, Compass, Minus, Plus, Rss } from 'lucide-react';
import type { ReactNode } from 'react';
import AppLogo from '@/components/app-logo';
import { AppWindow } from '@/components/app-window';
import { LandingGround } from '@/components/landing-ground';
import { LandingHorizon } from '@/components/landing-horizon';
import { LandingNook } from '@/components/landing-nook';
import { LandingSky } from '@/components/landing-sky';
import { LandingPicture } from '@/components/landing-picture';
import { SkipLink } from '@/components/skip-link';
import { ThemeSwitch } from '@/components/theme-switch';
import { TryAsGuest } from '@/components/try-as-guest';
import { Button } from '@/components/ui/button';
import { useHeaderVisibility } from '@/hooks/use-header-visibility';
import { prepareThemeFade, useThemeFade } from '@/hooks/use-theme-fade';
import { cn } from '@/lib/utils';
import { accessibility, dashboard, login, register } from '@/routes';

const features = [
    {
        picture: 'mailbox',
        title: 'All your feeds together',
        text: 'Follow the sites you love in one place, newest first.',
    },
    {
        picture: 'open-book',
        title: 'Read without distractions',
        text: 'Settle into a clean reader, without ads and trackers.',
    },
    {
        picture: 'stacked-books',
        title: 'Save for later',
        text: 'Keep good stories close at hand.',
    },
];

const steps = [
    {
        title: 'Find a feed',
        text: 'Pick from our suggestions, or paste the address of any site.',
    },
    {
        title: 'Follow your favorites',
        text: 'Group them into categories as you go.',
    },
    {
        title: 'Read at your pace',
        text: 'Catch up today, or save a story for later.',
    },
];

const questions = [
    {
        question: 'What is an RSS reader?',
        answer: 'It brings new posts from the websites you follow into one place. Many sites publish a list of their newest articles that apps can read, called an RSS or Atom feed. Cove checks those lists for you.',
    },
    {
        question: 'Can I try Cove without an account?',
        answer: 'Yes. The demo starts with a set of good feeds, and everything works. It is deleted after a while without activity. Sign up before that, and your feeds and reading progress come with you.',
    },
    {
        question: 'How do I add a feed?',
        answer: 'Paste the address of a website, and Cove looks for its feed. You can also pick from the suggestions in Discover.',
    },
    {
        question: 'Can I import my subscriptions?',
        answer: 'Yes. Export them from your other reader as an OPML file, the format most feed readers use, and import it here. You can export your feeds from Cove the same way.',
    },
    {
        question: 'Can I read whole articles here?',
        answer: 'That depends on the site. Some feeds share the full article, others only a summary. There is always a link to the original.',
    },
    {
        question: 'Why is it called Cove?',
        answer: 'A cove is a small, sheltered bay. The sea still comes in, but the water is calm. Cove does the same for reading: everything you follow arrives, without the noise around it.',
    },
];

const sections = [
    { href: '#features', title: 'Features' },
    { href: '#how-it-works', title: 'How it works' },
    { href: '#faq', title: 'FAQ' },
];

const headingClass =
    'font-editorial text-4xl leading-[1.1] font-semibold tracking-tight text-balance md:text-5xl';

const buttonClass = 'h-12 px-6 text-base font-semibold pointer-coarse:h-12';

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

function Eyebrow({ children }: { children: ReactNode }) {
    return (
        <p className="flex items-center gap-2.5 text-sm font-semibold tracking-[0.18em] text-primary uppercase">
            {children}
        </p>
    );
}

/** The main button of the page, which goes on where people left off. */
function StartButton() {
    const { auth } = usePage().props;

    return (
        <Button size="lg" className={buttonClass} asChild>
            {auth.user ? (
                <Link href={dashboard()} prefetch>
                    Open your feeds
                    <ArrowRight aria-hidden="true" />
                </Link>
            ) : (
                <Link href={register()}>
                    Start free
                    <ArrowRight aria-hidden="true" />
                </Link>
            )}
        </Button>
    );
}

export default function Welcome() {
    const { auth } = usePage().props;
    const header = useHeaderVisibility();
    useThemeFade();

    return (
        <>
            <Head title="Your feeds, at your pace">
                <meta
                    head-key="description"
                    name="description"
                    content="New articles from the sites you love, without ads or noise. Try it without an account."
                />
            </Head>
            <SkipLink />
            <div className="landing isolate overflow-x-clip bg-background font-sans">
                <LandingGround of="page" className="fixed inset-0 -z-10" />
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
                    {header.visibility !== 'top' && (
                        <LandingGround
                            of="page"
                            className="absolute inset-0 -z-10"
                        />
                    )}
                    <div
                        data-blends=""
                        className="mx-auto flex w-full max-w-page items-center gap-2 px-4 py-4 sm:gap-4 md:px-8 md:py-6"
                    >
                        {/* The name wraps out of view when there is no room for it. */}
                        <p className="flex h-8 min-w-8 flex-wrap gap-x-2 overflow-hidden">
                            <AppLogo />
                        </p>
                        <nav
                            aria-label="Page sections"
                            className="mx-auto max-lg:hidden"
                        >
                            <SectionLinks className="flex gap-8 font-medium" />
                        </nav>
                        <nav
                            aria-label="Account"
                            className="flex shrink-0 items-center gap-0.5 max-lg:ml-auto sm:gap-2"
                        >
                            <ThemeSwitch
                                className="transition-colors max-sm:w-9"
                                onPointerEnter={prepareThemeFade}
                                onFocus={prepareThemeFade}
                            />
                            {(!auth.user || auth.guestLifetime) && (
                                <Button
                                    variant="ghost"
                                    className="max-sm:px-2 sm:text-base"
                                    asChild
                                >
                                    <Link href={login()}>Log in</Link>
                                </Button>
                            )}
                            <Button
                                className="max-sm:px-3 sm:text-base"
                                asChild
                            >
                                {auth.user ? (
                                    <Link href={dashboard()} prefetch>
                                        Your feeds
                                    </Link>
                                ) : (
                                    <Link href={register()}>Get started</Link>
                                )}
                            </Button>
                        </nav>
                    </div>
                </header>

                <main id="main-content" tabIndex={-1} className="outline-none">
                    <div className="@container">
                        {/* The picture starts behind the header, and lower when the text needs more sky. The window rises when the screen is too short to show it. */}
                        <section
                            aria-labelledby="intro"
                            className="relative pb-4 [--head:5.25rem] [--sky:max(0rem,5.75rem-6.3cqw,25.5rem-33cqw)] md:not-in-data-[contrast=high]:min-h-[calc(var(--sky)+64cqw-var(--head))]"
                        >
                            <div className="relative">
                                <LandingSky />
                                <div
                                    data-blends=""
                                    className="relative z-10 mx-auto max-w-page px-4 pt-6 md:min-h-[calc(max(33rem,min(41cqw,100svh-10rem))-var(--head))] md:px-8 md:pt-8"
                                >
                                    <Eyebrow>
                                        <Rss
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                        Personal RSS reader
                                    </Eyebrow>
                                    <h1
                                        id="intro"
                                        className="mt-4 font-editorial text-[clamp(2.75rem,5.4cqw,5.25rem)] leading-[1.02] font-semibold tracking-tight"
                                    >
                                        <span className="block">
                                            Your feeds.{' '}
                                        </span>
                                        <span className="block italic">
                                            At your pace.
                                        </span>
                                    </h1>
                                    <p className="mt-4 max-w-sm text-lg text-balance">
                                        New articles from the sites you love,
                                        without ads or noise.
                                    </p>
                                    {/* Phones have two equal buttons in a row, or below each other when they do not fit. Larger screens have the note above them, where the sea is not behind it. */}
                                    <div
                                        className={cn(
                                            'mt-7 flex flex-col gap-3',
                                            !auth.user && 'md:mt-4',
                                        )}
                                    >
                                        <div
                                            className={cn(
                                                'flex flex-wrap gap-3',
                                                !auth.user &&
                                                    'max-sm:grid max-sm:max-w-md max-sm:grid-cols-[repeat(auto-fit,minmax(9.75rem,1fr))]',
                                            )}
                                        >
                                            <StartButton />
                                            {!auth.user && (
                                                <TryAsGuest
                                                    size="lg"
                                                    variant="outline"
                                                    className={cn(
                                                        buttonClass,
                                                        'border-primary',
                                                    )}
                                                >
                                                    <Compass aria-hidden="true" />
                                                    Try the demo
                                                </TryAsGuest>
                                            )}
                                        </div>
                                        {!auth.user && (
                                            <p className="text-sm md:order-first">
                                                No account needed for the demo.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <LandingHorizon
                                name="hero"
                                sizes="(min-width: 48rem) 100vw, 165vw"
                                isFirst
                                className="relative -mt-4 -ml-[65%] aspect-3/2 w-[165%] max-md:mask-t-from-90% max-md:mask-t-to-97% md:absolute md:inset-x-0 md:top-[calc(var(--sky)-var(--head))] md:m-0 md:w-full"
                            />
                            <div className="relative z-10 mx-auto max-w-6xl px-4 max-md:mt-10 not-in-data-[contrast=high]:max-md:-mt-[34cqw] md:px-10">
                                <AppWindow />
                            </div>
                        </section>
                    </div>

                    <section
                        aria-labelledby="features"
                        data-blends=""
                        className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-20"
                    >
                        <div className="flex flex-col items-center gap-4 text-center">
                            <Eyebrow>Features</Eyebrow>
                            <h2 id="features" className={headingClass}>
                                A quieter way to read
                            </h2>
                        </div>
                        <ul
                            role="list"
                            className="mt-10 grid gap-x-10 gap-y-12 text-center md:grid-cols-3"
                        >
                            {features.map((feature) => (
                                <li key={feature.title}>
                                    <LandingPicture
                                        name={feature.picture}
                                        width={720}
                                        height={540}
                                        className="mx-auto h-auto w-full max-w-88"
                                    />
                                    <h3 className="mt-4 font-editorial text-2xl font-semibold text-balance">
                                        {feature.title}
                                    </h3>
                                    <p className="mx-auto mt-2 max-w-64 text-muted-foreground">
                                        {feature.text}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section
                        aria-labelledby="how-it-works"
                        className="@container relative isolate bg-sidebar"
                    >
                        <LandingGround
                            of="sidebar"
                            className="absolute inset-0 -z-10"
                        />
                        <div className="relative md:flex md:min-h-[min(50cqw,46rem)] md:items-center">
                            <div className="relative z-10 mx-auto w-full max-w-page px-4 py-16 md:px-8">
                                <div
                                    data-blends=""
                                    className="md:max-w-[36cqw] lg:max-w-sm"
                                >
                                    <Eyebrow>How it works</Eyebrow>
                                    <h2
                                        id="how-it-works"
                                        className={cn(headingClass, 'mt-4')}
                                    >
                                        Make Cove your own
                                    </h2>
                                    <ol
                                        role="list"
                                        className="mt-10 grid gap-8"
                                    >
                                        {steps.map((step, index) => (
                                            <li
                                                key={step.title}
                                                className="flex gap-4"
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground"
                                                >
                                                    {index + 1}
                                                </span>
                                                <div>
                                                    <h3 className="font-editorial text-xl font-semibold">
                                                        {step.title}
                                                    </h3>
                                                    <p className="mt-1 text-muted-foreground">
                                                        {step.text}
                                                    </p>
                                                </div>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            </div>
                            <LandingNook
                                sizes="(min-width: 48rem) 60vw, 100vw"
                                className="relative aspect-square w-full max-md:-mt-8 md:absolute md:inset-y-0 md:right-0 md:aspect-auto md:w-[min(58cqw,54rem)] md:max-xl:mask-l-from-80% xl:mask-l-from-97%"
                            />
                        </div>
                    </section>

                    <section
                        aria-labelledby="faq"
                        data-blends=""
                        className="mx-auto max-w-4xl px-4 py-16 md:px-8 md:py-24"
                    >
                        <h2
                            id="faq"
                            className={cn(headingClass, 'text-center')}
                        >
                            Frequently asked questions
                        </h2>
                        <div className="mt-10 divide-y divide-input border-b border-input">
                            {questions.map(({ question, answer }, index) => (
                                <details
                                    key={question}
                                    className="group"
                                    open={index === 0}
                                >
                                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-editorial text-xl font-semibold [&::-webkit-details-marker]:hidden">
                                        {question}
                                        <Plus
                                            aria-hidden="true"
                                            className="size-5 shrink-0 group-open:hidden"
                                        />
                                        <Minus
                                            aria-hidden="true"
                                            className="hidden size-5 shrink-0 group-open:block"
                                        />
                                    </summary>
                                    <p className="max-w-2xl pb-5 text-muted-foreground">
                                        {answer}
                                    </p>
                                </details>
                            ))}
                        </div>
                    </section>

                    <section aria-labelledby="start" className="@container">
                        {/* As tall as the picture, with enough room below the text for the lighthouse on small screens. */}
                        <div className="relative overflow-hidden px-4 pt-10 text-center not-in-data-[contrast=high]:min-h-[max(33.4cqw,26rem)] in-data-[contrast=high]:pb-24 md:pt-[min(7cqw,8rem)]">
                            <div
                                data-blends=""
                                className="relative z-10 flex flex-col items-center gap-7"
                            >
                                <h2
                                    id="start"
                                    className={cn(headingClass, 'md:text-6xl')}
                                >
                                    Find your quiet place.
                                </h2>
                                <StartButton />
                            </div>
                            <LandingHorizon
                                name="sunset"
                                sizes="(min-width: 60rem) 100vw, 60rem"
                                className="absolute right-0 bottom-0 aspect-3/1 w-full min-w-240 mask-t-from-75%"
                            />
                        </div>
                    </section>
                </main>

                <footer
                    data-blends=""
                    className="bg-primary text-primary-foreground dark:bg-background dark:text-foreground"
                >
                    <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-6 md:px-8">
                        <p className="flex items-center gap-2 [&_svg]:text-primary-foreground dark:[&_svg]:text-brand">
                            <AppLogo />
                        </p>
                        <nav
                            aria-label="Footer"
                            className="flex flex-wrap items-center gap-x-6 text-sm"
                        >
                            <SectionLinks className="flex gap-x-6 lg:hidden" />
                            <Link
                                href={accessibility()}
                                className="inline-flex min-h-9 items-center underline-offset-4 hover:underline pointer-coarse:min-h-11"
                            >
                                Accessibility
                            </Link>
                        </nav>
                    </div>
                </footer>
            </div>
        </>
    );
}
