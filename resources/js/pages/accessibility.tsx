import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import AppearanceTabs from '@/components/appearance-tabs';
import AppLogoIcon from '@/components/app-logo-icon';
import { ContrastControl } from '@/components/display-controls';
import { SkipLink } from '@/components/skip-link';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { dashboard, home, login } from '@/routes';
import { edit as editAppearance } from '@/routes/appearance';

const features = [
    {
        title: 'Reading',
        items: [
            'Choose the font, text size, line spacing and line length of articles.',
            'Pick Lexend, a font with wide and simple letters, for the whole app.',
            'Use the light or dark theme, each with a high contrast version.',
        ],
    },
    {
        title: 'Keyboard',
        items: [
            'Every action works without a mouse, and the focused control has a clear outline.',
            'At the start of a page, a link skips the navigation.',
            'Press ? in the app to see all shortcuts, or to turn off the ones that use a single key.',
        ],
    },
    {
        title: 'Screen readers',
        items: [
            'Pages have landmarks and headings to move between.',
            'New pages, search results and unread counts are announced when they change.',
            'Form errors are read together with their field.',
        ],
    },
    {
        title: 'Color and motion',
        items: [
            'Unread articles, feed problems and the current page also use text, an icon or a line, not only color.',
            'Animations are turned off when your device asks for reduced motion.',
        ],
    },
];

export default function Accessibility() {
    const { auth, name } = usePage().props;

    return (
        <>
            <Head title="Accessibility">
                <meta
                    head-key="description"
                    name="description"
                    content="How Frontpage supports different ways of reading, what was tested, and what does not work yet."
                />
            </Head>
            <SkipLink />
            <header className="mx-auto flex w-full max-w-content items-center justify-between gap-4 px-4 py-4 md:px-6">
                <Link
                    href={home()}
                    className="flex items-center gap-2 font-semibold"
                >
                    <span className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                        <AppLogoIcon className="size-5 fill-current" />
                    </span>
                    {name}
                </Link>
                <Button variant="ghost" asChild>
                    {auth.user ? (
                        <Link href={dashboard()}>Your feeds</Link>
                    ) : (
                        <Link href={login()}>Log in</Link>
                    )}
                </Button>
            </header>
            <main
                id="main-content"
                tabIndex={-1}
                className="mx-auto w-full max-w-content space-y-12 px-4 pt-8 pb-16 outline-none md:px-6"
            >
                <div className="space-y-3">
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Accessibility
                    </h1>
                    <p className="text-muted-foreground">
                        {name} should be comfortable to read for everyone. This
                        page explains what helps with that, how it was tested
                        and what does not work yet.
                    </p>
                </div>

                <Section title="Adjust this page">
                    <AppearanceTabs />
                    <ContrastControl />
                    {auth.user && (
                        <p>
                            <TextLink href={editAppearance()}>
                                Change how articles look
                            </TextLink>
                        </p>
                    )}
                </Section>

                <Section title="What is included">
                    {features.map((feature) => (
                        <div key={feature.title}>
                            <h3 className="font-semibold">{feature.title}</h3>
                            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                                {feature.items.map((item) => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </Section>

                <Section title="How it was tested">
                    <p className="text-muted-foreground">
                        The goal is level AA of the Web Content Accessibility
                        Guidelines (WCAG) 2.2. With high contrast, text meets
                        the stricter level AAA for contrast.
                    </p>
                    <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                        <li>
                            Automated tests check the text colors of every theme
                            whenever the code changes.
                        </li>
                        <li>
                            Pages were checked in a browser for headings, labels
                            and keyboard use, on computer and phone sizes.
                        </li>
                        <li>
                            It has not been tested with a screen reader or by
                            people with disabilities yet, so there can be
                            problems that these checks do not find.
                        </li>
                    </ul>
                </Section>

                <Section title="Known limits">
                    <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                        <li>
                            Articles come from other websites. Their pictures
                            can lack descriptions, and their headings can be out
                            of order.
                        </li>
                        <li>
                            Animated pictures inside articles keep moving, also
                            with reduced motion.
                        </li>
                        <li>
                            Theme and reading settings are kept in this browser,
                            so choose them again on another device.
                        </li>
                    </ul>
                </Section>

                <Section title="Report a problem">
                    <p className="text-muted-foreground">
                        Is something hard to use?{' '}
                        <a
                            href="https://github.com/brandeth/rss-reader/issues"
                            className="text-foreground underline decoration-muted-foreground underline-offset-4 hover:decoration-current"
                        >
                            Describe it on GitHub
                        </a>
                        . It helps to mention your browser and any assistive
                        technology you use.
                    </p>
                </Section>
            </main>
        </>
    );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section aria-label={title} className="space-y-5">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            {children}
        </section>
    );
}
