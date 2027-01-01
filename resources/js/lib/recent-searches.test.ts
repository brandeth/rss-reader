import { expect, test } from 'vite-plus/test';
import { addRecentSearch, parseRecentSearches } from '@/lib/recent-searches';

test('the latest search comes first', () => {
    expect(addRecentSearch(['css'], 'react')).toEqual(['react', 'css']);
});

test('a repeated search moves to the front', () => {
    expect(addRecentSearch(['css', 'React'], 'react')).toEqual([
        'react',
        'css',
    ]);
});

test('only five searches are kept', () => {
    expect(addRecentSearch(['a', 'b', 'c', 'd', 'e'], 'f')).toEqual([
        'f',
        'a',
        'b',
        'c',
        'd',
    ]);
});

test('someone only sees their own searches', () => {
    const stored = '{"userId":1,"searches":["css"]}';

    expect(parseRecentSearches(stored, 1)).toEqual(['css']);
    expect(parseRecentSearches(stored, 2)).toEqual([]);
});

test.each([
    null,
    '',
    'not json',
    'null',
    '[]',
    '{"userId":1}',
    '{"userId":1,"searches":"css"}',
    '{"userId":1,"searches":[1,null]}',
])('unusable searches are ignored: %s', (stored) => {
    expect(parseRecentSearches(stored, 1)).toEqual([]);
});
