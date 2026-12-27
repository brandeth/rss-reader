/** What a shortcut does. It returns false to leave the key to the browser. */
type Action = () => boolean | void;

/** Actions by key, such as "j", "g h" for two keys in a row, or "mod+k" for Ctrl or Cmd. */
export type Shortcuts = Record<string, Action>;

type KeyPress = Pick<
    KeyboardEvent,
    'key' | 'altKey' | 'ctrlKey' | 'metaKey' | 'repeat' | 'timeStamp'
>;

const SEQUENCE_MS = 1500;
const SEQUENCE_START = 'g';
/** Holding one of these keys down keeps moving. */
const REPEATABLE = ['j', 'k'];

const registered: Shortcuts[] = [];
let sequenceStartedAt: number | null = null;

/**
 * Make shortcuts available until the returned function is called.
 */
export function addShortcuts(shortcuts: Shortcuts): () => void {
    registered.push(shortcuts);

    return () => {
        registered.splice(registered.indexOf(shortcuts), 1);
    };
}

/**
 * Do what a shortcut does. Returns whether there was anything to do.
 */
export function runShortcut(keys: string): boolean {
    const action = registered.findLast((shortcuts) => keys in shortcuts)?.[
        keys
    ];

    return action !== undefined && action() !== false;
}

/**
 * Get the shortcut that a key press completes, if any.
 */
export function readKeys(press: KeyPress): string | null {
    // Shift on its own is pressed on the way to a key like "?".
    if (press.key === 'Shift') {
        return null;
    }

    const isSequence =
        sequenceStartedAt !== null &&
        press.timeStamp - sequenceStartedAt <= SEQUENCE_MS;
    const key = press.key.length === 1 ? press.key.toLowerCase() : press.key;
    sequenceStartedAt = null;

    if (press.altKey || (press.repeat && !REPEATABLE.includes(key))) {
        return null;
    }

    if (press.ctrlKey || press.metaKey) {
        return `mod+${key}`;
    }

    if (isSequence) {
        return `${SEQUENCE_START} ${key}`;
    }

    if (key === SEQUENCE_START) {
        sequenceStartedAt = press.timeStamp;

        return null;
    }

    return key;
}
