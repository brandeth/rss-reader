import type { ReactNode } from 'react';

export type Command = {
    id: string;
    label: string;
    /** What kind of command this is, such as "Category". */
    kind: string;
    icon: ReactNode;
    run: () => void;
};

/** Enough to choose from, and quick to show for someone with hundreds of feeds. */
const MAX_COMMANDS = 50;

/** Make capitals and accents not matter. */
export function simplify(text: string): string {
    return text
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase();
}

/** Lower is better. Commands that do not match have no rank. */
function rank(command: Command, search: string): number | null {
    const label = simplify(command.label);
    const text = `${label} ${simplify(command.kind)}`;

    if (!search.split(/\s+/).every((word) => text.includes(word))) {
        return null;
    }

    if (label.startsWith(search)) {
        return 0;
    }

    return ` ${label}`.includes(` ${search}`) ? 1 : 2;
}

/**
 * Get the commands that contain every word of a search, with the closest matches first.
 */
export function findCommands(commands: Command[], search: string): Command[] {
    const text = simplify(search.trim());

    return commands
        .map((command) => ({ command, rank: rank(command, text) }))
        .filter((match) => match.rank !== null)
        .sort((a, b) => a.rank! - b.rank!)
        .slice(0, MAX_COMMANDS)
        .map(({ command }) => command);
}
