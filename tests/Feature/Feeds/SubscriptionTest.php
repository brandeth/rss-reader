<?php

use App\Actions\Feeds\HostResolver;
use App\Enums\FeedError;
use App\Enums\FeedStatus;
use App\Models\Category;
use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\ItemRead;
use App\Models\SavedItem;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

use function Pest\Laravel\mock;

const VALID_FEED = '<rss version="2.0"><channel><title>Example</title><item><title>Hello</title></item></channel></rss>';

beforeEach(function () {
    Http::preventStrayRequests();

    mock(HostResolver::class)->shouldReceive('resolve')->andReturn(['93.184.216.34']);
});

test('a feed is added with its items', function () {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create();
    Http::fake(['https://example.com/feed' => Http::response(VALID_FEED)]);

    $response = $this->actingAs($user)->post(route('subscriptions.store'), ['url' => 'Example.com/feed', 'category_id' => $category->id]);

    $subscription = Subscription::sole();
    $response->assertRedirect(route('subscriptions.show', $subscription));
    expect($subscription)->user_id->toBe($user->id)->category_id->toBe($category->id)
        ->and($subscription->feed)->url->toBe('https://example.com/feed')->title->toBe('Example')->status->toBe(FeedStatus::Active)
        ->and($subscription->items()->sole()->title)->toBe('Hello');
});

test('the feed of a website is found from its address', function () {
    Http::fake([
        'https://example.com' => Http::response('<html><head><link rel="alternate" type="application/rss+xml" href="/rss.xml"></head></html>'),
        'https://example.com/rss.xml' => Http::response(VALID_FEED),
    ]);

    $this->actingAs(User::factory()->create())->post(route('subscriptions.store'), ['url' => 'https://example.com'])->assertSessionHasNoErrors();

    expect(Feed::sole()->url)->toBe('https://example.com/rss.xml');
});

test('a feed that somebody already follows is shared without fetching it again', function () {
    $feed = Feed::factory()->has(Subscription::factory())->create(['url' => 'https://example.com/feed', 'last_succeeded_at' => now()]);
    $user = User::factory()->create();

    $this->actingAs($user)->post(route('subscriptions.store'), ['url' => 'https://example.com/feed'])->assertSessionHasNoErrors();

    expect($user->subscriptions()->sole()->feed_id)->toBe($feed->id);
});

test('a feed can only be followed once', function () {
    $user = User::factory()->create();
    Feed::factory()->has(Subscription::factory()->for($user))
        ->create(['url' => 'https://example.com/feed', 'title' => 'Example', 'last_succeeded_at' => now()]);

    $this->actingAs($user)->post(route('subscriptions.store'), ['url' => 'https://example.com/feed'])
        ->assertSessionHasErrors(['url' => 'You already follow this feed as “Example”.']);

    expect($user->subscriptions()->count())->toBe(1);
});

test('a feed cannot be added once the user follows the maximum', function () {
    $user = User::factory()->create();
    Subscription::factory()->count(Subscription::MAX_PER_USER)->for($user)->create();
    Feed::factory()->create(['url' => 'https://example.com/feed', 'last_succeeded_at' => now()]);

    $this->actingAs($user)->post(route('subscriptions.store'), ['url' => 'https://example.com/feed'])
        ->assertSessionHasErrors(['url' => 'You can follow up to 500 feeds. Unfollow one to add another.']);

    expect($user->subscriptions()->count())->toBe(Subscription::MAX_PER_USER);
});

test('addresses without a readable feed are explained and nothing is saved', function (string $url, mixed $response, FeedError $error) {
    Http::fake(['https://example.com/*' => $response]);

    $this->actingAs(User::factory()->create())->post(route('subscriptions.store'), ['url' => $url])
        ->assertSessionHasErrors(['url' => $error->message()]);

    $this->assertDatabaseEmpty(Feed::class);
    $this->assertDatabaseEmpty(Subscription::class);
})->with([
    'web page without a feed' => ['https://example.com/page', fn () => Http::response('<html><body>Hi</body></html>'), FeedError::NotAFeed],
    'missing page' => ['https://example.com/page', fn () => Http::response('', 404), FeedError::NotFound],
    'private address' => ['http://127.0.0.1/feed', fn () => Http::response(VALID_FEED), FeedError::BlockedAddress],
    'other scheme' => ['ftp://example.com/feed', fn () => Http::response(VALID_FEED), FeedError::InvalidUrl],
]);

test('a feed cannot be put in the category of another user', function () {
    $user = User::factory()->create();
    $category = Category::factory()->create();
    $subscription = Subscription::factory()->for($user)->create();
    $this->actingAs($user);

    $this->post(route('subscriptions.store'), ['url' => 'https://example.com/feed', 'category_id' => $category->id])->assertSessionHasErrors('category_id');
    $this->patch(route('subscriptions.update', $subscription), ['category_id' => $category->id])->assertSessionHasErrors('category_id');

    expect($subscription->refresh()->category_id)->toBeNull();
});

test('a feed can be given another title and category', function () {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create();
    $subscription = Subscription::factory()->for($user)->create();
    $this->actingAs($user);

    $this->patch(route('subscriptions.update', $subscription), ['custom_title' => 'Mine', 'category_id' => $category->id])
        ->assertRedirect(route('subscriptions.index'));
    expect($subscription->refresh())->custom_title->toBe('Mine')->category_id->toBe($category->id);

    $this->patch(route('subscriptions.update', $subscription), ['custom_title' => '', 'category_id' => '']);
    expect($subscription->refresh())->custom_title->toBeNull()->category_id->toBeNull();
});

test('unfollowing removes the user\'s read and saved items but keeps a shared feed', function () {
    [$user, $other] = User::factory()->count(2)->create();
    $feed = Feed::factory()->create();
    $subscription = Subscription::factory()->for($user)->for($feed)->create();
    Subscription::factory()->for($other)->for($feed)->create();
    FeedItem::factory()->for($feed)->readBy($user)->readBy($other)->savedBy($user)->savedBy($other)->create();

    $this->actingAs($user)->delete(route('subscriptions.destroy', $subscription))->assertRedirect(route('subscriptions.index'));

    $this->assertModelMissing($subscription);
    $this->assertModelExists($feed);
    expect(ItemRead::sole()->user_id)->toBe($other->id)
        ->and(SavedItem::sole()->user_id)->toBe($other->id);
});

test('a feed is deleted when nobody follows it anymore', function () {
    $subscription = Subscription::factory()->create();
    FeedItem::factory()->create(['feed_id' => $subscription->feed_id]);

    $this->actingAs($subscription->user)->delete(route('subscriptions.destroy', $subscription));

    $this->assertDatabaseEmpty(Feed::class);
    $this->assertDatabaseEmpty(FeedItem::class);
});

test('subscriptions of other users return 404', function () {
    $subscription = Subscription::factory()->create();
    $this->actingAs(User::factory()->create());

    $this->get(route('subscriptions.edit', $subscription))->assertNotFound();
    $this->patch(route('subscriptions.update', $subscription), ['custom_title' => 'Changed'])->assertNotFound();
    $this->delete(route('subscriptions.destroy', $subscription))->assertNotFound();

    expect($subscription->refresh()->custom_title)->toBeNull();
});

test('the management pages show the user\'s feeds and categories', function () {
    $user = User::factory()->create();
    Category::factory()->for($user)->create(['name' => 'Design']);
    $feed = Feed::factory()->create(['title' => 'Broken', 'status' => FeedStatus::Error, 'last_error' => FeedError::NotFound]);
    $subscription = Subscription::factory()->for($user)->for($feed)->create();
    Subscription::factory()->create();
    $this->actingAs($user);

    $this->get(route('subscriptions.index'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('feeds/index')
        ->has('feeds', 1)
        ->where('feeds.0.title', 'Broken')
        ->where('feeds.0.health', 'error')
        ->where('feeds.0.problem', FeedError::NotFound->message())
        ->where('categories.0.name', 'Design'));
    $this->get(route('subscriptions.create'))->assertOk()->assertInertia(fn (Assert $page) => $page->component('feeds/create'));
    $this->get(route('subscriptions.edit', $subscription))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('feeds/edit')->where('feed.id', $subscription->id));
});

test('feeds with a problem are listed first with their next check', function () {
    $user = User::factory()->create();
    foreach (['Alpha' => FeedStatus::Active, 'Beta' => FeedStatus::Error, 'Gamma' => FeedStatus::Active, 'Omega' => FeedStatus::Dead] as $title => $status) {
        Feed::factory()->has(Subscription::factory()->for($user))->create([
            'title' => $title, 'status' => $status, 'next_fetch_at' => '2024-01-01 10:00:00',
        ]);
    }

    $this->actingAs($user)->get(route('subscriptions.index'))->assertInertia(fn (Assert $page) => $page
        ->where('feeds', fn ($feeds): bool => $feeds->pluck('title')->all() === ['Beta', 'Omega', 'Alpha', 'Gamma'])
        ->where('feeds.0.nextCheckAt', '2024-01-01T10:00:00Z'));
});

test('the management page tells how many saved items each feed has', function () {
    [$user, $other] = User::factory()->count(2)->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    FeedItem::factory()->for($feed)->savedBy($user)->create();
    FeedItem::factory()->for($feed)->savedBy($other)->create();

    $this->actingAs($user)->get(route('subscriptions.index'))
        ->assertInertia(fn (Assert $page) => $page->where('feeds.0.savedCount', 1));
});
