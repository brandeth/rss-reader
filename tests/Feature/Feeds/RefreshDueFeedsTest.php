<?php

use App\Actions\Feeds\HostResolver;
use App\Jobs\RefreshFeedJob;
use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\Subscription;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

use function Pest\Laravel\artisan;
use function Pest\Laravel\freezeTime;
use function Pest\Laravel\mock;

// Starter feeds are always refreshed, so these tests go without them.
beforeEach(fn () => config(['feeds.starter' => []]));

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
