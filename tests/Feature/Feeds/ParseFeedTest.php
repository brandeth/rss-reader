<?php

use App\Actions\Feeds\ParsedFeed;
use App\Actions\Feeds\ParseFeed;
use App\Enums\FeedError;
use App\Exceptions\FeedException;

function parseFeed(string $body, ?string $contentType = null): ParsedFeed
{
    return app(ParseFeed::class)->handle($body, $contentType, 'https://feeds.example.com/feed.xml');
}

function parseFeedFixture(string $name): ParsedFeed
{
    return parseFeed((string) file_get_contents(base_path("tests/Fixtures/feeds/{$name}.xml")));
}

function rssWithItem(string $item): string
{
    return '<rss version="2.0"><channel><title>Feed</title><item>'.$item.'</item></channel></rss>';
}

function feedErrorOf(callable $callback): ?FeedError
{
    try {
        $callback();
    } catch (FeedException $exception) {
        return $exception->error;
    }

    return null;
}

test('RSS 2.0 feeds are parsed', function () {
    $feed = parseFeedFixture('rss2');

    expect($feed)
        ->title->toBe('Tips & Tricks')
        ->description->toBe('Notes on CSS')
        ->siteUrl->toBe('https://example.com/')
        ->items->toHaveCount(3);

    expect($feed->items[0])
        ->guid->toBe('post-1')
        ->url->toBe('https://example.com/details?a=1&b=2')
        ->title->toBe('Using the <details> element – a guide')
        ->author->toBe('Ada Lovelace')
        ->summary->toBe('A short intro.')
        ->content->toBe('<p>Full text</p><pre><code>&lt;details&gt;</code></pre>')
        ->and($feed->items[0]->publishedAt?->toIso8601ZuluString())->toBe('2024-01-15T15:30:00Z');
});

test('RSS items without optional fields are parsed', function () {
    [, $titleOnly, $untitled] = parseFeedFixture('rss2')->items;

    expect($titleOnly)
        ->url->toBe('https://example.com/only-a-title')
        ->author->toBe('Grace Hopper')
        ->summary->toBeNull()
        ->content->toBeNull()
        ->publishedAt->toBeNull();

    expect($untitled)
        ->title->toBe('An untitled note')
        ->url->toBeNull();
});

test('Atom feeds are parsed', function () {
    $feed = parseFeedFixture('atom');

    expect($feed)
        ->title->toBe('Field & Notes')
        ->description->toBe('Things I learned')
        ->siteUrl->toBe('https://example.org/blog/')
        ->iconUrl->toBe('https://example.org/icon.png');

    expect($feed->items[0])
        ->url->toBe('https://example.org/blog/2024/first')
        ->author->toBe('Linus')
        ->summary->toBe('Short summary')
        ->content->toContain('<p>Hello <strong>there</strong></p>')
        ->and($feed->items[0]->publishedAt?->toIso8601ZuluString())->toBe('2024-01-15T08:30:00Z');

    expect($feed->items[1])
        ->author->toBe('Margaret, Katherine')
        ->and($feed->items[1]->publishedAt?->toIso8601ZuluString())->toBe('2024-02-01T00:00:00Z');
});

test('RSS 1.0 feeds are parsed', function () {
    $feed = parseFeedFixture('rss1');

    expect($feed)
        ->title->toBe('Old School')
        ->items->toHaveCount(1);

    expect($feed->items[0])
        ->title->toBe('First')
        ->url->toBe('https://example.net/1')
        ->author->toBe('Tim')
        ->and($feed->items[0]->publishedAt?->toIso8601ZuluString())->toBe('2024-01-15T10:30:00Z');
});

test('text is converted to UTF-8', function (string $body, ?string $contentType) {
    expect(parseFeed($body, $contentType)->items[0]->title)->toBe('Café “quoted”');
})->with(function () {
    $xml = rssWithItem('<title>Café “quoted”</title>');
    $windows = mb_convert_encoding($xml, 'Windows-1252', 'UTF-8');

    return [
        'Windows-1252 declared in XML' => ['<?xml version="1.0" encoding="windows-1252"?>'.$windows, null],
        'Windows-1252 declared as ISO-8859-1' => ['<?xml version="1.0" encoding="ISO-8859-1"?>'.$windows, null],
        'Windows-1252 declared in the header' => [$windows, 'text/xml; charset=windows-1252'],
        'Windows-1252 declared as UTF-8' => ['<?xml version="1.0" encoding="UTF-8"?>'.$windows, null],
        'UTF-8 declared as ISO-8859-1' => ['<?xml version="1.0" encoding="ISO-8859-1"?>'.$xml, null],
        'UTF-8 with a byte order mark' => ["\xEF\xBB\xBF".$xml, null],
        'UTF-16' => ["\xFF\xFE".mb_convert_encoding($xml, 'UTF-16LE', 'UTF-8'), null],
    ];
});

test('common XML mistakes are repaired without losing text', function (string $body, string $title) {
    expect(parseFeed($body)->items[0]->title)->toBe($title);
})->with([
    'HTML entities' => [rssWithItem('<title>One&nbsp;&mdash;&nbsp;two</title>'), 'One — two'],
    'bare ampersands' => [rssWithItem('<title>Q&A at AT&T</title>'), 'Q&A at AT&T'],
    'control characters' => [rssWithItem("<title>Bell\x07 rings</title>"), 'Bell rings'],
    'leading whitespace' => ["\n\n <?xml version=\"1.0\"?>".rssWithItem('<title>Late start</title>'), 'Late start'],
    'cut off file' => ['<rss><channel><title>Feed</title><item><title>Complete</title></item><item><title>Cut o', 'Complete'],
]);

test('extensions with an undeclared namespace are read', function () {
    $item = parseFeed(rssWithItem('<title>Post</title><dc:creator>Ada</dc:creator>'))->items[0];

    expect($item->author)->toBe('Ada');
});

test('repeated items are only kept once', function () {
    $items = parseFeed(rssWithItem('<guid>1</guid><title>First</title></item><item><guid>1</guid><title>Again</title>'))->items;

    expect($items)->toHaveCount(1)
        ->and($items[0]->title)->toBe('First');
});

test('XML entities cannot read files or expand', function (string $doctype) {
    $feed = parseFeed($doctype.rssWithItem('<title>Start &x; end</title>'));

    expect($feed->items[0]->title)->toBe('Start &x; end');
})->with([
    'external file' => ['<!DOCTYPE rss [<!ENTITY x SYSTEM "file:///etc/hosts">]>'],
    'internal expansion' => ['<!DOCTYPE rss [<!ENTITY y "yy"><!ENTITY x "&y;&y;">]>'],
]);

test('files that are not feeds are rejected', function (string $body, FeedError $error) {
    expect(feedErrorOf(fn () => parseFeed($body)))->toBe($error);
})->with([
    'web page' => ['<!DOCTYPE html><html><head><title>Hi</title></head><body><p>Hello<br></body></html>', FeedError::NotAFeed],
    'other XML' => ['<urlset><url/></urlset>', FeedError::NotAFeed],
    'JSON' => ['{"items": []}', FeedError::NotAFeed],
    'empty file' => ['', FeedError::NotAFeed],
    'RSS without a channel' => ['<rss version="2.0"></rss>', FeedError::Malformed],
]);

test('only articles that are more than a teaser are kept', function (string $ending, bool $isKept) {
    $text = str_repeat('Words about something. ', 20).$ending;

    $item = parseFeed('<rss version="2.0"><channel><item><title>A</title><description><![CDATA[<p>'.$text.'</p>]]></description></item></channel></rss>')->items[0];

    expect($item->content !== null)->toBe($isKept)
        ->and($item->summary)->toStartWith('Words about something.');
})->with([
    'complete' => ['The end.', true],
    'mentions reading more' => ['Read more books this year.', true],
    'read more' => ['<a href="/a">Read more</a>', false],
    'keep reading' => ['Keep reading.', false],
    'full article' => ['Read Full Article', false],
    'named website' => ['Continue reading on Example »', false],
    'cut off' => ['And then…', false],
]);

test('summaries leave out text that only links to the article or its comments', function (string $description, ?string $summary) {
    $item = parseFeed(rssWithItem('<title>A</title><description><![CDATA['.$description.']]></description>'))->items[0];

    expect($item->summary)->toBe($summary);
})->with([
    'article and comments' => [
        '<p>Article URL: <a href="https://example.com/a">https://example.com/a</a></p><p>Comments URL: <a href="https://news.example.com/item?id=1">https://news.example.com/item?id=1</a></p><p>Points: 645</p><p># Comments: 263</p>',
        null,
    ],
    'text before the comments' => [
        '<p>Which books are short?</p><p>Comments URL: https://news.example.com/item?id=1</p><p>Points: 5</p><p># Comments: 2</p>',
        'Which books are short?',
    ],
    'only addresses' => ['https://example.com/a, https://example.com/b https://example.com/c...', null],
    'only an invitation to read on' => ['Continue reading on Example »', null],
    'text before the invitation' => ['<p>A short intro.</p><p>Continue reading on Example »</p>', 'A short intro.'],
    'text with an address' => ['The source is at https://example.com/a for everyone.', 'The source is at https://example.com/a for everyone.'],
    'text about comments' => ['Comments URL: what it means', 'Comments URL: what it means'],
]);
