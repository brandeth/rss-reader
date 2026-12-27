export type TextPart = { text: string; isMatch: boolean };

/** How far into a text the first match may be before the text starts closer to it. */
const MAX_LEAD = 100;
const LEAD = 40;

function matchWords(search: string): RegExp | null {
    const words = search
        .split(/\s+/)
        .filter((word) => word !== '')
        // The longest word goes first, because it can start with a shorter one.
        .sort((a, b) => b.length - a.length)
        .map((word) => word.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&'));

    return words.length > 0 ? new RegExp(`(${words.join('|')})`, 'giu') : null;
}

/**
 * Split a text into the parts that match a word of the search and the parts between them.
 */
export function splitByMatch(text: string, search: string): TextPart[] {
    const pattern = matchWords(search);

    if (pattern === null) {
        return [{ text, isMatch: false }];
    }

    // Splitting by a group puts the matches at the odd positions.
    return text
        .split(pattern)
        .map((part, index) => ({ text: part, isMatch: index % 2 === 1 }))
        .filter((part) => part.text !== '');
}

/**
 * Leave out the start of a long text when the first match would be too far down to see.
 */
export function startNearMatch(text: string, search: string): string {
    const index = matchWords(search)?.exec(text)?.index ?? 0;

    if (index <= MAX_LEAD) {
        return text;
    }

    const wordStart = text.indexOf(' ', index - LEAD) + 1;

    return `…${text.slice(wordStart > 0 && wordStart <= index ? wordStart : index)}`;
}
