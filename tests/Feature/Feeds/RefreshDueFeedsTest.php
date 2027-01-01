<?php

use App\Actions\Feeds\HostResolver;
use App\Enums\FeedStatus;
use App\Enums\RefreshInterval;
use App\Jobs\RefreshFeedJob;
use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

use function Pest\Laravel\artisan;
use function Pest\Laravel\freezeTime;
use function Pest\Laravel\mock;

// Starter feeds are always refreshed and curated feeds always have an icon, so these tests go without them.
beforeEach(fn () => config(['feeds.starter' => [], 'feeds.suggested' => []]));

test('only feeds that are due and have subscribers are queued', function () {
    freezeTime();
    Queue::fake([RefreshFeedJob::class]);
    $new = Feed::factory()->has(Subscription::factory()->count(2))->create();
    $due = Feed::factory()->has(Subscription::factory())->create(['next_fetch_at' => now()]);
    Feed::factory()->has(Subscription::factory())->create(['next_fetch_at' => now()->addSecond()]);
    Feed::factory()->create();

    artisan('feeds:refresh')->assertSuccessful();

    expect(Queue::pushed(RefreshFeedJob::class)->map(fn (RefreshFeedJob $job): int => $job->feed->id)->all())
        ->toBe([$new->id, $due->id]);
});

/**
 * Create a working feed that was checked a number of minutes ago, with a follower for each interval.
 *
 * @param  array<string, mixed>  $attributes
 */
function checkedFeed(int $minutesAgo, array $attributes, RefreshInterval ...$intervals): Feed
{
    $feed = Feed::factory()->create(['status' => FeedStatus::Active, 'last_attempted_at' => now()->subMinutes($minutesAgo), ...$attributes]);

    foreach ($intervals as $interval) {
        Subscription::factory()->for($feed)->for(User::factory()->state(['refresh_interval' => $interval]))->create();
    }

    return $feed;
}

test('a feed is checked as often as its most eager follower wants', function (int $minutesAgo, array $intervals, bool $isDue) {
    freezeTime();
    checkedFeed($minutesAgo, [], ...$intervals);

    expect(Feed::query()->due()->exists())->toBe($isDue);
})->with([
    'before a quarter of an hour' => [13, [RefreshInterval::QuarterHour], false],
    'after a quarter of an hour' => [15, [RefreshInterval::QuarterHour], true],
    'before half an hour' => [28, [RefreshInterval::HalfHour], false],
    'after half an hour' => [30, [RefreshInterval::HalfHour], true],
    'before an hour' => [58, [RefreshInterval::Hour], false],
    'after an hour' => [60, [RefreshInterval::Hour], true],
    'shortest interval counts' => [15, [RefreshInterval::Hour, RefreshInterval::QuarterHour], true],
    'manual follower does not hold others back' => [30, [RefreshInterval::Manual, RefreshInterval::HalfHour], true],
    'only manual followers' => [10000, [RefreshInterval::Manual, RefreshInterval::Manual], false],
]);

test('a fetch that starts just after the scheduler ran does not cost an extra round', function () {
    $this->travelTo('2024-03-01 12:00:20');
    $feed = checkedFeed(0, [], RefreshInterval::QuarterHour);

    $this->travelTo('2024-03-01 12:15:00');

    expect(Feed::query()->due()->sole()->is($feed))->toBeTrue();
});

test('the longer wait of a website goes before the interval of a user', function () {
    freezeTime();
    checkedFeed(60, ['next_fetch_at' => now()->addMinute()], RefreshInterval::QuarterHour);

    expect(Feed::query()->due()->exists())->toBeFalse();
});

test('a feed with a problem is retried on its own schedule, unless everyone checks it themselves', function (RefreshInterval $interval, bool $isDue) {
    freezeTime();
    checkedFeed(15, ['status' => FeedStatus::Error, 'next_fetch_at' => now()], $interval);

    expect(Feed::query()->due()->exists())->toBe($isDue);
})->with([
    'automatic' => [RefreshInterval::Hour, true],
    'manual' => [RefreshInterval::Manual, false],
]);

test('a new feed is fetched once for someone who checks feeds themselves', function () {
    checkedFeed(0, ['status' => FeedStatus::Pending, 'last_attempted_at' => null], RefreshInterval::Manual);

    expect(Feed::query()->due()->exists())->toBeTrue();
});

test('starter feeds stay up to date without automatic followers', function (int $minutesAgo, bool $isDue) {
    freezeTime();
    config([
        'feeds.refresh_interval' => 30,
        'feeds.starter' => ['Design' => [['title' => 'Starter', 'url' => 'https://starter.test/feed']]],
    ]);
    checkedFeed($minutesAgo, ['starter_url' => 'https://starter.test/feed'], RefreshInterval::Manual);

    expect(Feed::query()->due()->exists())->toBe($isDue);
})->with([
    'before the interval' => [28, false],
    'after the interval' => [30, true],
]);

test('a feed is not queued twice', function () {
    Queue::fake([RefreshFeedJob::class]);
    Feed::factory()->has(Subscription::factory())->create();

    artisan('feeds:refresh');
    artisan('feeds:refresh');

    Queue::assertPushedTimes(RefreshFeedJob::class, 1);
});

test('a queued refresh fetches the feed', function () {
    Http::preventStrayRequests();
    Http::fake(['https://example.com/feed' => Http::response('<rss><channel><item><title>Hello</title></item></channel></rss>')]);
    mock(HostResolver::class)->shouldReceive('resolve')->andReturn(['93.184.216.34']);
    Feed::factory()->has(Subscription::factory())->create(['url' => 'https://example.com/feed']);

    artisan('feeds:refresh');

    expect(FeedItem::sole()->title)->toBe('Hello');
});

test('a website is not asked for more than ten feeds a minute', function () {
    Http::preventStrayRequests();
    Http::fake(['https://example.com/*' => Http::response('', 304)]);
    mock(HostResolver::class)->shouldReceive('resolve')->andReturn(['93.184.216.34']);
    Feed::factory()->count(11)->has(Subscription::factory())
        ->sequence(fn ($sequence): array => ['url' => "https://example.com/{$sequence->index}"])
        ->create();

    artisan('feeds:refresh');

    Http::assertSentCount(10);
});
