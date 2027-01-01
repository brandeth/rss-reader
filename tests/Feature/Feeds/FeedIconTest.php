<?php

use App\Actions\Feeds\FetchFeedIcon;
use App\Actions\Feeds\HostResolver;
use App\Actions\Feeds\RefreshFeed;
use App\Jobs\FetchFeedIconJob;
use App\Models\Feed;
use App\Models\FeedIcon;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;

use function Pest\Laravel\artisan;
use function Pest\Laravel\freezeTime;
use function Pest\Laravel\mock;

const SVG_ICON = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';

beforeEach(function () {
    Http::preventStrayRequests();
    config(['feeds.starter' => [], 'feeds.suggested' => []]);

    mock(HostResolver::class)->shouldReceive('resolve')->andReturnUsing(
        fn (string $host): array => [$host === 'internal.example' ? '10.0.0.5' : '93.184.216.34'],
    );
});

function iconToFetch(string $url = 'https://example.com/favicon.ico'): FeedIcon
{
    return FeedIcon::factory()->create(['url' => $url, 'type' => null, 'content' => null, 'checked_at' => null]);
}

test('an icon is copied and shown without a session', function () {
    $icon = iconToFetch();
    Http::fake(['https://example.com/favicon.ico' => Http::response(SVG_ICON, 200, ['Content-Type' => 'text/plain'])]);

    app(FetchFeedIcon::class)->handle($icon);

    $response = $this->get((string) $icon->copyUrl())
        ->assertOk()
        ->assertHeader('Content-Type', 'image/svg+xml')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('Cache-Control', 'max-age=2592000, public')
        ->assertHeaderMissing('Set-Cookie');
    expect($response->getContent())->toBe(SVG_ICON)
        ->and($response->headers->get('Content-Security-Policy'))->toContain("default-src 'none'", 'sandbox');
});

test('anything but a small image counts as a missing icon', function (string $url, mixed $response) {
    $icon = iconToFetch($url);
    Http::fake([$url => $response]);

    app(FetchFeedIcon::class)->handle($icon);

    expect($icon->refresh())
        ->checked_at->not->toBeNull()
        ->copyUrl()->toBeNull();
    $this->get(route('feed-icons.show', $icon->id))->assertNotFound();
})->with([
    'missing' => ['https://example.com/favicon.ico', fn () => Http::response('', 404)],
    'web page' => ['https://example.com/favicon.ico', fn () => Http::response('<!DOCTYPE html><html><script>alert(1)</script></html>', 200, ['Content-Type' => 'image/png'])],
    'too large' => ['https://example.com/favicon.ico', fn () => Http::response(SVG_ICON.str_repeat(' ', 256 * 1024))],
    'private server' => ['https://internal.example/favicon.ico', fn () => Http::response(SVG_ICON)],
]);

test('a stored icon stays when the website has a problem', function () {
    $icon = FeedIcon::factory()->create(['url' => 'https://example.com/favicon.ico']);
    Http::fake(['https://example.com/favicon.ico' => Http::response('', 500)]);

    app(FetchFeedIcon::class)->handle($icon);

    expect($icon->refresh()->copyUrl())->not->toBeNull();
});

test('a new feed asks for its icon, and feeds of the same website share it', function () {
    $rss = '<rss version="2.0"><channel><link>https://example.com/blog</link><item><title>Hello</title></item></channel></rss>';
    Http::fake(['https://example.com/*' => Http::response($rss)]);
    $feeds = collect(['a', 'b'])->map(fn (string $path): Feed => Feed::factory()->create(['url' => "https://example.com/{$path}"]));

    $feeds->each(fn (Feed $feed) => app(RefreshFeed::class)->handle($feed));

    $icon = FeedIcon::sole();
    expect($icon->url)->toBe('https://example.com/favicon.ico')
        ->and($feeds->map(fn (Feed $feed): ?int => $feed->refresh()->feed_icon_id)->all())->toBe([$icon->id, $icon->id]);
    Queue::assertPushedTimes(FetchFeedIconJob::class, 1);
});

test('icons are checked again after a while, and missing ones sooner', function (?string $type, ?int $daysAgo, bool $isDue) {
    freezeTime();
    FeedIcon::factory()->has(Feed::factory())->create(['type' => $type, 'checked_at' => $daysAgo === null ? null : now()->subDays($daysAgo)]);

    artisan('feeds:refresh')->assertSuccessful();

    Queue::assertPushedTimes(FetchFeedIconJob::class, $isDue ? 1 : 0);
})->with([
    'never checked' => [null, null, true],
    'missing today' => [null, 0, false],
    'missing yesterday' => [null, 1, true],
    'stored recently' => ['image/png', 29, false],
    'stored long ago' => ['image/png', 30, true],
]);

test('curated feeds get an icon before anybody follows them', function () {
    config(['feeds.suggested' => ['Design' => [
        ['title' => 'Codrops', 'url' => 'https://example.com/feed', 'site_url' => 'https://example.com/', 'description' => 'Demos'],
    ]]]);
    $user = User::factory()->create();

    artisan('feeds:refresh')->assertSuccessful();
    $this->actingAs($user)->get(route('discover'))->assertInertia(fn (Assert $page) => $page
        ->where('topics.0.feeds.0.iconUrl', null));

    $icon = FeedIcon::sole();
    $icon->update(['type' => 'image/png', 'content' => '']);
    artisan('feeds:refresh')->assertSuccessful();
    $this->actingAs($user)->get(route('discover'))->assertInertia(fn (Assert $page) => $page
        ->where('topics.0.feeds.0.iconUrl', "/feed-icons/{$icon->id}"));
});

test('feeds from before icons were stored are connected, and unused icons are deleted', function () {
    $feed = Feed::factory()->create(['site_url' => 'https://example.com/', 'last_succeeded_at' => now()]);
    $unused = FeedIcon::factory()->create();

    artisan('feeds:refresh')->assertSuccessful();

    expect($feed->refresh()->icon?->url)->toBe('https://example.com/favicon.ico');
    $this->assertModelMissing($unused);
});

test('lists show the stored icon without loading the image', function () {
    $user = User::factory()->create();
    $icon = FeedIcon::factory()->create();
    Subscription::factory()->for($user)->for(Feed::factory()->for($icon, 'icon'))->create();

    $this->actingAs($user)->get(route('digest'))->assertInertia(fn (Assert $page) => $page
        ->where('sidebar.uncategorized.feeds.0.iconUrl', "/feed-icons/{$icon->id}"));
    expect(Feed::sole()->icon?->getAttributes())->not->toHaveKey('content');
});
