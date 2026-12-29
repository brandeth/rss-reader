import { expect, test } from 'vite-plus/test';
import {
    findSuggestedFeeds,
    followedUrls,
    initials,
} from '@/lib/suggested-feeds';
import type { SuggestedFeed, Topic } from '@/types';

function feed(
    title: string,
    description = '',
    subscriptionId: number | null = null,
): SuggestedFeed {
    return {
        url: `https://${title}.test/feed`,
        siteUrl: `https://${title}.test/`,
        title,
        description,
        iconUrl: '',
        subscriptionId,
    };
}

const topics: Topic[] = [
    {
        name: 'Frontend',
        feeds: [feed('React', 'Release news'), feed('WebKit', 'Safari', 1)],
    },
    { name: 'Design', feeds: [feed('Codrops', 'Creative demos', 2)] },
];

function titles(...options: Parameters<typeof findSuggestedFeeds>[1][]) {
    return findSuggestedFeeds(topics, Object.assign({}, ...options)).map(
        ({ name, total, feeds }) => [name, total, feeds.map((f) => f.title)],
    );
}

test('without a filter, every topic is shown', () => {
    expect(titles({})).toEqual([
        ['Frontend', 2, ['React', 'WebKit']],
        ['Design', 1, ['Codrops']],
    ]);
});

test('every word must match the title, description or topic', () => {
    expect(titles({ text: ' safari  FRONTEND ' })).toEqual([
        ['Frontend', 2, ['WebKit']],
    ]);
    expect(titles({ text: 'safari design' })).toEqual([]);
});

test('hidden feeds still count towards the total, and empty topics are left out', () => {
    expect(titles({ hidden: followedUrls(topics) })).toEqual([
        ['Frontend', 2, ['React']],
    ]);
});

test('one topic can be shown', () => {
    expect(titles({ topic: 'Design' })).toEqual([['Design', 1, ['Codrops']]]);
    expect(titles({ topic: 'Design', text: 'react' })).toEqual([]);
});

test.each([
    ['Ahmad Shadeed', 'AS'],
    ['Chrome for Developers', 'CD'],
    ['Nielsen Norman Group', 'NG'],
    ['Piccalilli', 'P'],
    ['web.dev', 'W'],
])('the initials of %s are %s', (title, letters) => {
    expect(initials(title)).toBe(letters);
});

test('an address finds the suggested feed of that website', () => {
    const urls = (text: string) =>
        findSuggestedFeeds(topics, { text }).flatMap(({ feeds }) =>
            feeds.map(({ title }) => title),
        );

    expect(urls('https://www.react.test/blog/first')).toEqual(['React']);
    expect(urls('other.test')).toEqual([]);
});
