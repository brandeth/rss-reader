import { expect, test } from 'vite-plus/test';
import { headerVisibility } from '@/lib/header-visibility';

test.each([
    ['scrolling down hides it', 400, 500, 'hidden'],
    ['scrolling up shows it', 500, 400, 'shown'],
    ['it stays in view near the top', 0, 60, 'shown'],
    ['the top of the page is recognized', 40, 0, 'top'],
    ['pulling past the top counts as the top', 0, -30, 'top'],
    ['tiny movements change nothing', 500, 497, null],
])('%s', (_, previous, current, expected) => {
    expect(headerVisibility(previous, current)).toBe(expected);
});
