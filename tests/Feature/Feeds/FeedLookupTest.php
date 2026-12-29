<?php

use App\Actions\Feeds\HostResolver;
use App\Enums\FeedError;
use App\Models\Feed;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\Http;

use function Pest\Laravel\mock;

const FEED_TO_FIND = '<rss version="2.0"><channel><title>Example</title><link>https://example.com/blog</link><description>All about examples</description><item><title>Hello</title></item></channel></rss>';

beforeEach(function () {
    Http::preventStrayRequests();

    mock(HostResolver::class)->shouldReceive('resolve')->andReturn(['93.184.216.34']);
});

test('visitors cannot look up feeds', function () {
    $this->postJson(route('discover.lookup'), ['url' => 'https://example.com'])->assertUnauthorized();
});

test('the feed of a website is described and nothing is saved', function () {
    Http::fake([
        'https://example.com' => Http::response('<html><head><link rel="alternate" type="application/rss+xml" href="/rss.xml"></head></html>'),
        'https://example.com/rss.xml' => Http::response(FEED_TO_FIND),
    ]);

    $this->actingAs(User::factory()->create())->postJson(route('discover.lookup'), ['url' => 'Example.com'])
        ->assertOk()
        ->assertExactJson(['feed' => [
            'url' => 'https://example.com/rss.xml',
            'siteUrl' => 'https://example.com/blog',
            'title' => 'Example',
            'description' => 'All about examples',
            'iconUrl' => 'https://example.com/favicon.ico',
            'subscriptionId' => null,
        ]]);

    $this->assertDatabaseEmpty(Feed::class);
    $this->assertDatabaseEmpty(Subscription::class);
});

test('a feed without a title is named after its website', function () {
    Http::fake(['https://example.com/feed' => Http::response('<rss version="2.0"><channel><item><title>Hello</title></item></channel></rss>')]);

    $this->actingAs(User::factory()->create())->postJson(route('discover.lookup'), ['url' => 'https://example.com/feed'])
        ->assertJsonPath('feed.title', 'example.com')
        ->assertJsonPath('feed.siteUrl', 'https://example.com/feed')
        ->assertJsonPath('feed.description', '');
});

test('a known feed is not fetched again and only shows the subscription of the user', function () {
    $feed = Feed::factory()->create(['url' => 'https://example.com/feed', 'last_succeeded_at' => now()]);
    $subscription = Subscription::factory()->for($feed)->create();

    $this->actingAs($subscription->user)->postJson(route('discover.lookup'), ['url' => 'https://example.com/feed'])
        ->assertJsonPath('feed.subscriptionId', $subscription->id);
    $this->actingAs(User::factory()->create())->postJson(route('discover.lookup'), ['url' => 'https://example.com/feed'])
        ->assertJsonPath('feed.subscriptionId', null);

    Http::assertNothingSent();
});

test('an address without a readable feed is explained', function (string $url, string $message) {
    Http::fake(['https://example.com/page' => Http::response('<html><body>Hi</body></html>')]);

    $this->actingAs(User::factory()->create())->postJson(route('discover.lookup'), ['url' => $url])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['url' => $message]);
})->with([
    'web page without a feed' => ['https://example.com/page', FeedError::NotAFeed->message()],
    'private address' => ['http://127.0.0.1/feed', FeedError::BlockedAddress->message()],
    'nothing' => ['', 'Enter the address of a website or feed.'],
]);
