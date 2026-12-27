import { splitByMatch } from '@/lib/highlight';

/**
 * Marks the words of a search in a text.
 */
export function Highlight({
    text,
    search = '',
}: {
    text: string;
    search?: string;
}) {
    return splitByMatch(text, search).map((part, index) =>
        part.isMatch ? (
            <mark
                key={index}
                className="rounded-xs bg-warning/20 text-foreground"
            >
                {part.text}
            </mark>
        ) : (
            part.text
        ),
    );
}
