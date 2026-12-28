import { expect, test } from 'vite-plus/test';
import { reverseKeyframes } from '@/lib/scene-change';

test('the way back passes the same places and slows down where the way there speeds up', () => {
    const sunset = [
        {
            translate: '0 0',
            offset: 0,
            easing: 'cubic-bezier(0.5, 0, 1, 0.75)',
        },
        { translate: '0 200%', offset: 0.25 },
        { translate: '0 200%', offset: 1 },
    ];

    expect(reverseKeyframes(sunset)).toEqual([
        { translate: '0 200%', offset: 0, easing: 'linear' },
        {
            translate: '0 200%',
            offset: 0.75,
            easing: 'cubic-bezier(0, 0.25, 0.5, 1)',
        },
        { translate: '0 0', offset: 1, easing: 'linear' },
    ]);
});
