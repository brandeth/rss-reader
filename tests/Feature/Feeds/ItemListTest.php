<?php

use App\Models\Category;
use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\Subscription;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests cannot see items', function () {
    $this->get(route('categories.uncategorized'))->assertRedirect(route('login'));
});

test('all items from followed feeds are listed newest first', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user)->state(['custom_title' => 'My name']))->create();
    FeedItem::factory()->for($feed)->create(['title' => 'Older', 'sort_at' => now()->subDay()]);
    FeedItem::factory()->for($feed)->readBy($user)->create(['title' => 'Newer', 'sort_at' => now()]);
    FeedItem::factory()->create(['title' => 'Not followed']);

    $this->actingAs($user)->get(route('dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('items')
        ->where('title', 'All Items')
        ->where('unreadCount', 1)
        ->has('items.data', 2)
        ->has('items.data.0', fn (Assert $item) => $item
            ->where('title', 'Newer')
            ->where('isRead', true)
            ->where('source.title', 'My name')
            ->etc())
        ->where('items.data.1.title', 'Older')
        ->where('items.data.1.isRead', false));
});

test('reading an item does not change it for other users', function () {
    [$reader, $other] = User::factory()->count(2)->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($other))->create();
    FeedItem::factory()->for($feed)->readBy($reader)->create();

    $this->actingAs($other)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('unreadCount', 1)
        ->where('items.data.0.isRead', false));
});

test('items can be limited to a category, a feed or uncategorized feeds', function () {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create(['name' => 'Design']);
    $inCategory = Subscription::factory()->for($user)->for($category)->create(['custom_title' => 'Designer']);
    $without = Subscription::factory()->for($user)->create();
    FeedItem::factory()->create(['feed_id' => $inCategory->feed_id, 'title' => 'In category']);
    FeedItem::factory()->create(['feed_id' => $without->feed_id, 'title' => 'Without category']);
    $this->actingAs($user);

    $this->get(route('categories.show', $category))->assertInertia(fn (Assert $page) => $page
        ->where('title', 'Design')->has('items.data', 1)->where('items.data.0.title', 'In category'));
    $this->get(route('subscriptions.show', $inCategory))->assertInertia(fn (Assert $page) => $page
        ->where('title', 'Designer')->where('feed.id', $inCategory->id)->has('items.data', 1)->where('items.data.0.title', 'In category'));
    $this->get(route('categories.uncategorized'))->assertInertia(fn (Assert $page) => $page
        ->has('items.data', 1)->where('items.data.0.title', 'Without category'));
});

test('categories and feeds of other users return 404', function () {
    $category = Category::factory()->create();
    $subscription = Subscription::factory()->create();
    $this->actingAs(User::factory()->create());

    $this->get(route('categories.show', $category))->assertNotFound();
    $this->get(route('subscriptions.show', $subscription))->assertNotFound();
});

test('the unread filter hides read items', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    FeedItem::factory()->for($feed)->readBy($user)->create();
    FeedItem::factory()->for($feed)->create(['title' => 'Unread']);

    $this->actingAs($user)->get(route('dashboard', ['filter' => 'unread']))->assertInertia(fn (Assert $page) => $page
        ->where('filter', 'unread')
        ->has('items.data', 1)
        ->where('items.data.0.title', 'Unread'));
});

test('the number of items that arrived after the page was opened can be requested', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    $seen = FeedItem::factory()->for($feed)->create();
    FeedItem::factory()->for($feed)->count(2)->create();
    FeedItem::factory()->create();

    $this->actingAs($user)->get(route('dashboard', ['after' => $seen->id]))->assertInertia(fn (Assert $page) => $page
        ->missing('newItemCount')
        ->reloadOnly('newItemCount', fn (Assert $page) => $page->where('newItemCount', 2)));
});

test('a list tells when one of its feeds was last updated', function () {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create();
    $follow = fn (?string $lastSucceededAt, ?Category $category) => Subscription::factory()->for($user)
        ->for(Feed::factory()->state(['last_succeeded_at' => $lastSucceededAt]))->create(['category_id' => $category?->id]);
    $follow('2024-01-01 10:00:00', $category);
    $follow('2024-01-01 09:00:00', $category);
    $follow('2024-01-02 10:00:00', null);
    $follow(null, null);
    Feed::factory()->has(Subscription::factory())->create(['last_succeeded_at' => '2024-01-03 10:00:00']);
    $this->actingAs($user);

    $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page->where('lastUpdatedAt', '2024-01-02T10:00:00Z'));
    $this->get(route('categories.show', $category))->assertInertia(fn (Assert $page) => $page->where('lastUpdatedAt', '2024-01-01T10:00:00Z'));
});

test('long lists are split without skipping items that share a date', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    FeedItem::factory()->for($feed)->count(35)->create(['sort_at' => '2024-01-01 00:00:00']);
    $this->actingAs($user);

    $first = $this->get(route('dashboard'))->inertiaProps('items');
    $second = $this->get(route('dashboard', ['cursor' => $first['meta']['next_cursor']]))->inertiaProps('items');

    expect($first['data'])->toHaveCount(30)
        ->and($second['data'])->toHaveCount(5)
        ->and(collect([...$first['data'], ...$second['data']])->pluck('id')->unique())->toHaveCount(35);
});
