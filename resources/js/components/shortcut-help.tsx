import { Checkbox } from '@/components/ui/checkbox';
import {
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useSingleKeys } from '@/hooks/use-single-keys';

type Shortcut = {
    label: string;
    /** Each entry is another way to do the same. Its keys are pressed after or with each other. */
    keys: string[][];
};

function getGroups(): { title: string; shortcuts: Shortcut[] }[] {
    const mod = /mac|iphone|ipad/i.test(navigator.userAgent) ? '⌘' : 'Ctrl';

    return [
        {
            title: 'Articles',
            shortcuts: [
                { label: 'Next article', keys: [['J']] },
                { label: 'Previous article', keys: [['K']] },
                {
                    label: 'Open the selected article',
                    keys: [['O'], ['Enter']],
                },
                { label: 'Open its website in a new tab', keys: [['V']] },
                { label: 'Save, or remove from saved', keys: [['S']] },
                { label: 'Mark as read or unread', keys: [['M']] },
                { label: 'Return from an article to the list', keys: [['U']] },
            ],
        },
        {
            title: 'Go to',
            shortcuts: [
                { label: 'All Items', keys: [['G', 'H']] },
                { label: 'Saved', keys: [['G', 'S']] },
                { label: 'Manage feeds', keys: [['G', 'F']] },
                { label: 'Search', keys: [['/']] },
            ],
        },
        {
            title: 'Anywhere',
            shortcuts: [
                { label: 'Find a feed, page or action', keys: [[mod, 'K']] },
                { label: 'Show or hide the sidebar', keys: [[mod, 'B']] },
                { label: 'Show these shortcuts', keys: [['?']] },
            ],
        },
    ];
}

export function ShortcutHelp({
    onCloseAutoFocus,
}: {
    onCloseAutoFocus: (event: Event) => void;
}) {
    const { areSingleKeysOn, setSingleKeysOn } = useSingleKeys();

    return (
        <DialogContent
            // Focus the list instead of the checkbox below it, so that the arrow keys scroll.
            onOpenAutoFocus={(event) => {
                event.preventDefault();
                (event.currentTarget as HTMLElement).focus();
            }}
            onCloseAutoFocus={onCloseAutoFocus}
            className="max-h-[calc(100dvh-2rem)] animate-none! overflow-y-auto outline-none!"
        >
            <DialogHeader>
                <DialogTitle>Keyboard shortcuts</DialogTitle>
                <DialogDescription>
                    Press two keys, like G and H, one after the other.
                </DialogDescription>
            </DialogHeader>
            {getGroups().map(({ title, shortcuts }) => (
                <section key={title} aria-label={title}>
                    <h3 className="pb-1 text-sm font-semibold">{title}</h3>
                    <dl className="divide-y text-sm">
                        {shortcuts.map(({ label, keys }) => (
                            <div
                                key={label}
                                className="flex items-center justify-between gap-4 py-1.5"
                            >
                                <dt className="text-muted-foreground">
                                    {label}
                                </dt>
                                <dd className="flex shrink-0 items-center gap-2">
                                    {keys.map((combination, index) => (
                                        <span
                                            key={combination.join(' ')}
                                            className="flex items-center gap-1"
                                        >
                                            {index > 0 && (
                                                <span className="pr-1 text-muted-foreground">
                                                    or
                                                </span>
                                            )}
                                            {combination.map((key) => (
                                                <kbd
                                                    key={key}
                                                    className="min-w-6 rounded border bg-muted px-1.5 py-0.5 text-center font-sans text-xs font-medium"
                                                >
                                                    {key}
                                                </kbd>
                                            ))}
                                        </span>
                                    ))}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </section>
            ))}
            <div className="flex items-start gap-3 border-t pt-4">
                <Checkbox
                    id="single-keys"
                    checked={areSingleKeysOn}
                    onCheckedChange={(checked) =>
                        setSingleKeysOn(checked === true)
                    }
                    aria-describedby="single-keys-help"
                />
                <div className="space-y-1">
                    <Label htmlFor="single-keys">
                        Use shortcuts without Ctrl or ⌘
                    </Label>
                    <p
                        id="single-keys-help"
                        className="text-sm text-muted-foreground"
                    >
                        Turn this off if they get in the way, for example with
                        speech input. This list stays available in your user
                        menu.
                    </p>
                </div>
            </div>
        </DialogContent>
    );
}
