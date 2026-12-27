import { afterEach, expect, test, vi } from 'vite-plus/test';
import { addShortcuts, readKeys, runShortcut } from '@/lib/shortcuts';

function press(key: string, options: Partial<KeyboardEvent> = {}) {
    return readKeys({
        key,
        altKey: false,
        ctrlKey: false,
        metaKey: false,
        repeat: false,
        timeStamp: 0,
        ...options,
    });
}

// Complete a sequence that a test may have left open.
afterEach(() => void press('Escape'));

test('keys are read without a difference between upper and lower case', () => {
    expect(press('j')).toBe('j');
    expect(press('J')).toBe('j');
    expect(press('?')).toBe('?');
    expect(press('Enter')).toBe('Enter');
});

test('Ctrl and Cmd are the same, and Alt is left to the browser', () => {
    expect(press('k', { ctrlKey: true })).toBe('mod+k');
    expect(press('k', { metaKey: true })).toBe('mod+k');
    expect(press('k', { altKey: true })).toBeNull();
});

test('two keys in a row are one shortcut', () => {
    expect(press('g')).toBeNull();
    expect(press('s', { timeStamp: 1000 })).toBe('g s');
    expect(press('s', { timeStamp: 1100 })).toBe('s');
});

test('a second key that comes too late counts on its own', () => {
    press('g');

    expect(press('s', { timeStamp: 1501 })).toBe('s');
});

test('Shift does not interrupt two keys in a row', () => {
    press('g');
    press('Shift', { timeStamp: 100 });

    expect(press('H', { timeStamp: 200 })).toBe('g h');
});

test('holding a key down only repeats moving', () => {
    expect(press('j', { repeat: true })).toBe('j');
    expect(press('s', { repeat: true })).toBeNull();
});

test('the shortcuts that were added last go first until they are removed', () => {
    const [first, second] = [vi.fn(), vi.fn()];
    const removeFirst = addShortcuts({ j: first });
    const removeSecond = addShortcuts({ j: second });

    expect(runShortcut('j')).toBe(true);
    removeSecond();
    expect(runShortcut('j')).toBe(true);
    removeFirst();
    expect(runShortcut('j')).toBe(false);

    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
});

test('a shortcut can leave the key to the browser', () => {
    const remove = addShortcuts({ Enter: () => false });

    expect(runShortcut('Enter')).toBe(false);
    remove();
});
