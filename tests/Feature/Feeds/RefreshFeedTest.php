<?php

use App\Actions\Feeds\HostResolver;
use App\Actions\Feeds\RefreshFeed;
use App\Enums\FeedError;
use App\Enums\FeedStatus;
use App\Models\Feed;
use Illuminate\Support\Facades\Http;

use function Pest\Laravel\mock;
use function Pest\Laravel\travelTo;

beforeEach(function () {
    Http::preventStrayRequests();
    travelTo('2024-03-01 12:00:00');

    mock(HostResolver::class)->shouldReceive('resolve')->andReturn(['93.184.216.34']);
});

function rssFeed(string ...$items): string
{
    return '<rss version="2.0"><channel><title>Fresh title</title>'
        .implode('', array_map(fn (string $item): string => "<item>{$item}</item>", $items))
        .'</channel></rss>';
}

test('a successful refresh stores the items and schedules the next one', function () {
    $feed = Feed::factory()->create([
        'url' => 'https://example.com/feed', 'status' => FeedStatus::Error, 'last_error' => FeedError::Timeout, 'failure_count' => 3,
    ]);
    Http::fake(['https://example.com/feed' => Http::response(
        rssFeed('<guid>1</guid><title>Hello</title><pubDate>Mon, 15 Jan 2024 10:30:00 GMT</pubDate>'),
        200,
        ['ETag' => '"v1"'],
    )]);

    app(RefreshFeed::class)->handle($feed);

    expect($feed->refresh())
        ->title->toBe('Fresh title')
        ->status->toBe(FeedStatus::Active)
        ->last_error->toBeNull()
        ->failure_count->toBe(0)
        ->etag->toBe('"v1"')
        ->and($feed->last_succeeded_at?->toDateTimeString())->toBe('2024-03-01 12:00:00')
        ->and($feed->next_fetch_at?->toDateTimeString())->toBe('2024-03-01 12:30:00');
    expect($feed->items()->sole())
        ->title->toBe('Hello')
        ->and($feed->items()->sole()->sort_at->toDateTimeString())->toBe('2024-01-15 10:30:00');
});

test('fetching an item again updates it in place', function () {
    $feed = Feed::factory()->create(['url' => 'https://example.com/feed']);
    Http::fakeSequence('https://example.com/feed')
        ->push(rssFeed('<guid>1</guid><title>Tpyo</title>'))
        ->push(rssFeed('<guid>1</guid><title>Typo</title>', '<guid>2</guid><title>New</title>'));

    app(RefreshFeed::class)->handle($feed);
    $original = $feed->items()->sole();
    travelTo('2024-03-02 12:00:00');
    app(RefreshFeed::class)->handle($feed);

    expect($feed->items()->count())->toBe(2)
        ->and($original->fresh())
        ->title->toBe('Typo')
        ->sort_at->toEqual($original->sort_at);
});

test('items without a date or with a future date are placed by the time they were found', function () {
    $feed = Feed::factory()->create(['url' => 'https://example.com/feed']);
    Http::fake(['https://example.com/feed' => Http::response(rssFeed(
        '<title>Scheduled</title><pubDate>Fri, 01 Mar 2024 18:00:00 GMT</pubDate>',
        '<title>Undated one</title>',
        '<title>Undated two</title>',
        '<title>Older</title><pubDate>Thu, 29 Feb 2024 18:00:00 GMT</pubDate>',
    ))]);

    app(RefreshFeed::class)->handle($feed);

    expect($feed->items()->orderByDesc('sort_at')->pluck('title')->all())
        ->toBe(['Scheduled', 'Undated one', 'Undated two', 'Older'])
        ->and($feed->items()->max('sort_at'))->toBe('2024-03-01 12:00:00')
        ->and($feed->items()->whereNull('published_at')->count())->toBe(2);
});

test('an unchanged feed keeps its details and counts as a success', function () {
    $feed = Feed::factory()->create(['url' => 'https://example.com/feed', 'title' => 'Kept', 'etag' => '"v1"']);
    Http::fake(['https://example.com/feed' => Http::response('', 304)]);

    app(RefreshFeed::class)->handle($feed);

    expect($feed->refresh())
        ->title->toBe('Kept')
        ->etag->toBe('"v1"')
        ->status->toBe(FeedStatus::Active);
});

test('a website can ask for a longer wait between fetches', function (int $maxAge, string $expected) {
    $feed = Feed::factory()->create(['url' => 'https://example.com/feed']);
    Http::fake(['https://example.com/feed' => Http::response(rssFeed(), 200, ['Cache-Control' => "max-age={$maxAge}"])]);

    app(RefreshFeed::class)->handle($feed);

    expect($feed->refresh()->next_fetch_at?->toDateTimeString())->toBe($expected);
})->with([
    'shorter than the interval' => [60, '2024-03-01 12:30:00'],
    'longer than the interval' => [7200, '2024-03-01 14:00:00'],
    'longer than a day' => [604800, '2024-03-02 12:00:00'],
]);

test('failures wait longer each time and keep the last success', function (int $failures, FeedStatus $status, string $nextFetch) {
    $feed = Feed::factory()->create([
        'url' => 'https://example.com/feed', 'failure_count' => $failures, 'last_succeeded_at' => '2024-02-01 00:00:00',
    ]);
    Http::fake(['https://example.com/feed' => Http::response('', 500)]);

    app(RefreshFeed::class)->handle($feed);

    expect($feed->refresh())
        ->status->toBe($status)
        ->last_error->toBe(FeedError::ServerError)
        ->failure_count->toBe($failures + 1)
        ->and($feed->last_succeeded_at?->toDateTimeString())->toBe('2024-02-01 00:00:00')
        ->and($feed->next_fetch_at?->toDateTimeString())->toBe($nextFetch);
})->with([
    'first' => [0, FeedStatus::Error, '2024-03-01 12:15:00'],
    'third' => [2, FeedStatus::Error, '2024-03-01 13:00:00'],
    'ninth' => [8, FeedStatus::Error, '2024-03-02 12:00:00'],
    'tenth' => [9, FeedStatus::Dead, '2024-03-08 12:00:00'],
]);

test('a feed that was removed for good is dead right away', function () {
    $feed = Feed::factory()->create(['url' => 'https://example.com/feed']);
    Http::fake(['https://example.com/feed' => Http::response('', 410)]);

    app(RefreshFeed::class)->handle($feed);

    expect($feed->refresh()->status)->toBe(FeedStatus::Dead);
});

test('a rate limited feed waits as long as the website asks', function () {
    $feed = Feed::factory()->create(['url' => 'https://example.com/feed']);
    Http::fake(['https://example.com/feed' => Http::response('', 429, ['Retry-After' => '7200'])]);

    app(RefreshFeed::class)->handle($feed);

    expect($feed->refresh()->next_fetch_at?->toDateTimeString())->toBe('2024-03-01 14:01:00');
});

test('a feed that moved for good gets its new address', function () {
    $feed = Feed::factory()->create(['url' => 'https://example.com/feed']);
    Http::fake([
        'https://example.com/feed' => Http::response('', 301, ['Location' => 'https://example.org/feed']),
        'https://example.org/feed' => Http::response(rssFeed()),
    ]);

    app(RefreshFeed::class)->handle($feed);

    expect($feed->refresh()->url)->toBe('https://example.org/feed');
});

test('a feed keeps its address when another feed already has the new one or it is not a feed', function (string $body, bool $isTaken) {
    $feed = Feed::factory()->create(['url' => 'https://example.com/feed']);
    if ($isTaken) {
        Feed::factory()->create(['url' => 'https://example.org/feed']);
    }
    Http::fake([
        'https://example.com/feed' => Http::response('', 301, ['Location' => 'https://example.org/feed']),
        'https://example.org/feed' => Http::response($body),
    ]);

    app(RefreshFeed::class)->handle($feed);

    expect($feed->refresh()->url)->toBe('https://example.com/feed');
})->with([
    'taken' => [rssFeed(), true],
    'not a feed' => ['<html><body>Home</body></html>', false],
]);
