import { describe, expect, test } from 'vite-plus/test';
import { addressHost } from '@/lib/address';

describe('addressHost', () => {
    test.each([
        ['example.com', 'example.com'],
        ['  https://www.Example.com/blog?page=1#top ', 'example.com'],
        ['http://blog.example.co.uk:8080/feed.xml', 'blog.example.co.uk'],
        ['bücher.example', 'bücher.example'],
    ])('finds the website in %s', (text, host) => {
        expect(addressHost(text)).toBe(host);
    });

    test.each([
        '',
        'react',
        'css tricks',
        'read example.com today',
        'version 2.0',
        '2.0',
        'ftp://example.com',
        'me@example.com',
    ])('does not see “%s” as an address', (text) => {
        expect(addressHost(text)).toBeNull();
    });
});
