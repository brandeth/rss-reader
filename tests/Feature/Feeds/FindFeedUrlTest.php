<?php

use App\Actions\Feeds\FindFeedUrl;

test('the feed of a web page is found', function (string $link, ?string $expected) {
    $html = "<!DOCTYPE html><html><head><title>Blog</title>{$link}</head><body><p>Hi</body></html>";

    expect((new FindFeedUrl)->handle($html, 'https://example.com/blog/'))->toBe($expected);
})->with([
    'RSS' => ['<link rel="alternate" type="application/rss+xml" href="https://example.com/feed">', 'https://example.com/feed'],
    'Atom with a relative address' => ['<link href=atom.xml type="application/atom+xml" rel="ALTERNATE">', 'https://example.com/blog/atom.xml'],
    'first of several' => ['<link rel="alternate" type="application/rss+xml" href="/a"><link rel="alternate" type="application/rss+xml" href="/b">', 'https://example.com/a'],
    'other alternate' => ['<link rel="alternate" hreflang="de" href="/de">', null],
    'none' => ['', null],
]);
