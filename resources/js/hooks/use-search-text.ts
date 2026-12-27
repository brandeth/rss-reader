import { useEffect, useRef, useState } from 'react';

const SEARCH_DELAY_MS = 300;

/**
 * Search while someone types, once they pause.
 *
 * @param search What the page shows the results of.
 */
export function useSearchText(
    search: string,
    onSearch: (text: string) => void,
) {
    const [text, setText] = useState(search);
    const timeout = useRef<number | undefined>(undefined);

    useEffect(() => () => window.clearTimeout(timeout.current), []);

    const find = (value: string) => {
        window.clearTimeout(timeout.current);

        if (value.trim() !== search) {
            onSearch(value.trim());
        }
    };

    const changeText = (value: string) => {
        setText(value);
        window.clearTimeout(timeout.current);
        timeout.current = window.setTimeout(() => find(value), SEARCH_DELAY_MS);
    };

    const clearText = () => {
        setText('');
        find('');
    };

    /** Get the text for a search that starts now, instead of the one that would follow the pause. */
    const takeText = () => {
        window.clearTimeout(timeout.current);

        return text.trim();
    };

    return {
        text,
        changeText,
        clearText,
        submitText: () => find(text),
        takeText,
    };
}
