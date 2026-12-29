<?php

use App\Actions\Feeds\HostResolver;
use App\Enums\FeedError;
use App\Enums\FeedStatus;
use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\User;
use Illuminate\Support\Facades\Http;

use function Pest\Laravel\mock;

beforeEach(function () {
    Http::preventStrayRequests();
    config([
        'feeds.starter' => [],
        'feeds.suggested' => ['Tech' => [
            ['title' => 'More', 'url' => 'https://more.test/feed', 'site_url' => 'https://more.test/', 'description' => 'Second'],
        ]],
    ]);

    mock(HostResolver::class)->shouldReceive('resolve')->andReturn(['93.184.216.34']);
});

function feedWithDays(int ...$days): string
{
    $items = array_map(fn (int $day): string => "<item><title>Day {$day}</title><link>https://more.test/{$day}</link><pubDate>".sprintf('%02d', $day).' Jan 2025 10:00:00 GMT</pubDate></item>', $days);

    return '<rss version="2.0"><channel><title>More</title>'.implode('', $items).'</channel></rss>';
}

test('visitors cannot preview feeds', function () {
    $this->getJson(route('discover.preview', ['url' => 'https://more.test/feed']))->assertUnauthorized();
});

test('the five latest headlines are read from the website and nothing is saved', function () {
    Http::fake(['https://more.test/feed' => Http::response(feedWithDays(2, 6, 1, 4, 5, 3))]);

    $this->actingAs(User::factory()->create())
        ->getJson(route('discover.preview', ['url' => 'https://more.test/feed']))
        ->assertOk()
        ->assertJsonPath('headlines.*.title', ['Day 6', 'Day 5', 'Day 4', 'Day 3', 'Day 2'])
        ->assertJsonPath('headlines.0', ['title' => 'Day 6', 'url' => 'https://more.test/6', 'date' => '2025-01-06T10:00:00Z']);

    $this->assertDatabaseEmpty(Feed::class);
});

test('headlines without a date or link are shown last', function () {
    Http::fake(['https://more.test/feed' => Http::response(str_replace('<item>', '<item><title>About</title></item><item>', feedWithDays(1)))]);

    $this->actingAs(User::factory()->create())
        ->getJson(route('discover.preview', ['url' => 'https://more.test/feed']))
        ->assertJsonPath('headlines.*.title', ['Day 1', 'About'])
        ->assertJsonPath('headlines.1', ['title' => 'About', 'url' => null, 'date' => null]);
});

test('a website is asked again only after a while', function () {
    Http::fake(['https://more.test/feed' => Http::response(feedWithDays(1))]);
    $this->actingAs(User::factory()->create());

    $this->getJson(route('discover.preview', ['url' => 'https://more.test/feed']))->assertOk();
    $this->getJson(route('discover.preview', ['url' => 'https://more.test/feed']))->assertJsonPath('headlines.0.title', 'Day 1');
    Http::assertSentCount(1);

    $this->travel(31)->minutes();
    $this->getJson(route('discover.preview', ['url' => 'https://more.test/feed']))->assertOk();
    Http::assertSentCount(2);
});

test('a feed that is kept up to date is not fetched, even after it moved', function () {
    $feed = Feed::factory()->create([
        'url' => 'https://more.test/new',
        'starter_url' => 'https://more.test/feed',
        'status' => FeedStatus::Active,
        'last_succeeded_at' => now()->subHours(23),
    ]);
    foreach (range(1, 6) as $day) {
        FeedItem::factory()->for($feed)->create(['title' => "Stored {$day}", 'sort_at' => "2025-01-0{$day} 10:00:00"]);
    }
    FeedItem::factory()->for($feed)->create(['title' => 'Without a date', 'published_at' => null, 'sort_at' => now()]);
    FeedItem::factory()->create(['title' => 'Other feed', 'sort_at' => now()]);

    $this->actingAs(User::factory()->create())
        ->getJson(route('discover.preview', ['url' => 'https://more.test/feed']))
        ->assertJsonPath('headlines.*.title', ['Stored 6', 'Stored 5', 'Stored 4', 'Stored 3', 'Stored 2']);

    Http::assertNothingSent();
});

test('a feed that is no longer kept up to date is read again', function (array $state) {
    $feed = Feed::factory()->create(['url' => 'https://more.test/feed', ...$state]);
    FeedItem::factory()->for($feed)->create(['title' => 'Old']);
    Http::fake(['https://more.test/feed' => Http::response(feedWithDays(1))]);

    $this->actingAs(User::factory()->create())
        ->getJson(route('discover.preview', ['url' => 'https://more.test/feed']))
        ->assertJsonPath('headlines.*.title', ['Day 1']);
})->with([
    'not checked for days' => fn () => ['status' => FeedStatus::Active, 'last_succeeded_at' => now()->subDays(2)],
    'last check failed' => fn () => ['status' => FeedStatus::Error, 'last_succeeded_at' => now()->subHour()],
]);

test('a problem with the website is explained and can be tried again at once', function () {
    Http::fake(['https://more.test/feed' => Http::sequence()->push('', 500)->push(feedWithDays(1))]);
    $this->actingAs(User::factory()->create());

    $this->getJson(route('discover.preview', ['url' => 'https://more.test/feed']))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['url' => FeedError::ServerError->message()]);
    $this->getJson(route('discover.preview', ['url' => 'https://more.test/feed']))->assertOk();
});

test('only suggested feeds can be previewed', function () {
    $this->actingAs(User::factory()->create())
        ->getJson(route('discover.preview', ['url' => 'http://localhost/feed']))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['url' => 'This feed is no longer suggested. Reload the page and try again.']);

    Http::assertNothingSent();
});
