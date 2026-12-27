<?php

use App\Models\Category;
use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\ItemRead;
use App\Models\Subscription;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Open the articles in turn by following a link, and get their titles.
 *
 * @param  array<string, mixed>  $query
 * @return list<string>
 */
function followArticles(FeedItem $item, string $link, array $query): array
{
    $titles = [];

    for ($id = $item->id; $id !== null; $id = $page['props'][$link]['id'] ?? null) {
        $page = test()->get(route('items.show', ['item' => $id, ...$query]))->assertOk()->inertiaPage();
        $titles[] = $page['props']['article']['title'];
    }

    return $titles;
}

test('guests cannot open the reader', function () {
    $this->get(route('items.show', FeedItem::factory()->create()))->assertRedirect(route('login'));
});

test('an article is shown with its details and safe content', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user)->state(['custom_title' => 'My blog']))->create();
    $item = FeedItem::factory()->for($feed)->create([
        'title' => 'Hello', 'author' => 'Ada', 'url' => 'https://example.com/hello', 'content' => '<p>Text</p><script>alert(1)</script>',
    ]);

    $this->actingAs($user)->get(route('items.show', $item))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('reader')
        ->where('isRead', false)
        ->has('article', fn (Assert $article) => $article
            ->where('title', 'Hello')
            ->where('author', 'Ada')
            ->where('url', 'https://example.com/hello')
            ->where('content', '<p>Text</p>')
            ->where('source.title', 'My blog')
            ->etc()));

    $this->assertDatabaseEmpty(ItemRead::class);
});

test('articles from feeds the user does not follow return 404', function () {
    $this->actingAs(User::factory()->create())->get(route('items.show', FeedItem::factory()->create()))->assertNotFound();
});

test('next and previous follow the order of the list', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    FeedItem::factory()->for($feed)->create(['title' => 'Third', 'sort_at' => '2024-01-01']);
    $last = FeedItem::factory()->for($feed)->create(['title' => 'Fourth', 'sort_at' => '2023-01-01']);
    FeedItem::factory()->for($feed)->create(['title' => 'Second', 'sort_at' => '2024-01-01']);
    $first = FeedItem::factory()->for($feed)->create(['title' => 'First', 'sort_at' => '2025-01-01']);
    FeedItem::factory()->create(['title' => 'Not followed', 'sort_at' => '2024-06-01']);
    $this->actingAs($user);

    expect(followArticles($first, 'next', []))->toBe(['First', 'Second', 'Third', 'Fourth'])
        ->and(followArticles($last, 'previous', []))->toBe(['Fourth', 'Third', 'Second', 'First']);
});

test('next stays in the list the article was opened from', function (string $list) {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create(['name' => 'Design']);
    $inList = Subscription::factory()->for($user)->create(['category_id' => $list === 'category' ? $category->id : null]);
    $other = Subscription::factory()->for($user)->create(['category_id' => $list === 'category' ? null : $category->id]);
    $first = FeedItem::factory()->create(['feed_id' => $inList->feed_id, 'title' => 'First', 'sort_at' => now()]);
    FeedItem::factory()->create(['feed_id' => $other->feed_id, 'title' => 'Other', 'sort_at' => now()->subHour()]);
    FeedItem::factory()->create(['feed_id' => $inList->feed_id, 'title' => 'Second', 'sort_at' => now()->subDay()]);
    $id = ['category' => $category->id, 'feed' => $inList->id, 'uncategorized' => null][$list];
    $this->actingAs($user);

    expect(followArticles($first, 'next', ['list' => $list, 'id' => $id]))->toBe(['First', 'Second']);
})->with(['category', 'feed', 'uncategorized']);

test('next skips read articles in the unread list', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    $first = FeedItem::factory()->for($feed)->create(['title' => 'First', 'sort_at' => now()]);
    FeedItem::factory()->for($feed)->readBy($user)->create(['title' => 'Read', 'sort_at' => now()->subHour()]);
    FeedItem::factory()->for($feed)->create(['title' => 'Second', 'sort_at' => now()->subDay()]);
    $this->actingAs($user);

    expect(followArticles($first, 'next', ['filter' => 'unread']))->toBe(['First', 'Second'])
        ->and(followArticles($first, 'next', []))->toBe(['First', 'Read', 'Second']);
});

test('a list that does not belong to the article falls back to all items', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    $item = FeedItem::factory()->for($feed)->create();
    $foreign = Category::factory()->create(['name' => 'Private']);

    $this->actingAs($user)->get(route('items.show', ['item' => $item, 'list' => 'category', 'id' => $foreign->id]))
        ->assertInertia(fn (Assert $page) => $page->where('list.type', 'all')->where('list.url', '/dashboard'));
});

test('the way back keeps the category and filter', function () {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create(['name' => 'Design']);
    $subscription = Subscription::factory()->for($user)->for($category)->create();
    $item = FeedItem::factory()->create(['feed_id' => $subscription->feed_id]);

    $this->actingAs($user)->get(route('items.show', ['item' => $item, 'list' => 'category', 'id' => $category->id, 'filter' => 'unread']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('list.title', 'Design')
            ->where('list.url', "/categories/{$category->id}?filter=unread"));
});

test('the list tells which articles can be read in the app', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    FeedItem::factory()->for($feed)->create(['content' => '<p>Text</p>', 'sort_at' => now()]);
    FeedItem::factory()->for($feed)->create(['content' => null, 'sort_at' => now()->subDay()]);

    $this->actingAs($user)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('items.data.0.hasContent', true)
        ->where('items.data.1.hasContent', false));
});

test('next and previous follow the order and search of the saved list', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    $first = FeedItem::factory()->for($feed)->savedBy($user, now())->create(['title' => 'Vue one', 'sort_at' => now()->subYear()]);
    FeedItem::factory()->for($feed)->savedBy($user, now()->subHour())->create(['title' => 'React', 'summary' => null, 'sort_at' => now()->subMonth()]);
    $last = FeedItem::factory()->for($feed)->savedBy($user, now()->subDay())->create(['title' => 'Vue two', 'sort_at' => now()]);
    FeedItem::factory()->for($feed)->create(['title' => 'Vue, not saved', 'sort_at' => now()->subWeek()]);
    $this->actingAs($user);

    expect(followArticles($first, 'next', ['list' => 'saved']))->toBe(['Vue one', 'React', 'Vue two'])
        ->and(followArticles($last, 'previous', ['list' => 'saved']))->toBe(['Vue two', 'React', 'Vue one'])
        ->and(followArticles($last, 'next', ['list' => 'saved', 'sort' => 'published']))->toBe(['Vue two', 'React', 'Vue one'])
        ->and(followArticles($first, 'next', ['list' => 'saved', 'search' => 'vue']))->toBe(['Vue one', 'Vue two']);
});

test('the way back to the saved list has the same address as the list', function (array $query) {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    $item = FeedItem::factory()->for($feed)->savedBy($user)->create();
    $this->actingAs($user);

    $url = $this->get(route('saved', $query))->inertiaPage()['url'];

    $this->get(route('items.show', ['item' => $item, 'list' => 'saved', ...$query]))->assertInertia(fn (Assert $page) => $page
        ->where('isSaved', true)
        ->where('list.type', 'saved')
        ->where('list.url', $url));
})->with([
    'default' => [[]],
    'sort and search' => [['sort' => 'published', 'search' => 'two words & more']],
]);

test('an article that is not saved falls back from the saved list to all items', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    $item = FeedItem::factory()->for($feed)->create();

    $this->actingAs($user)->get(route('items.show', ['item' => $item, 'list' => 'saved']))
        ->assertInertia(fn (Assert $page) => $page->where('isSaved', false)->where('list.type', 'all'));
});

test('next and previous stay within the results of a search', function () {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create();
    $inCategory = Subscription::factory()->for($user)->for($category)->create();
    $other = Subscription::factory()->for($user)->create(['category_id' => null]);
    $first = FeedItem::factory()->create(['feed_id' => $inCategory->feed_id, 'title' => 'Vue one', 'sort_at' => now()]);
    FeedItem::factory()->create(['feed_id' => $inCategory->feed_id, 'title' => 'React', 'summary' => null, 'sort_at' => now()->subHour()]);
    FeedItem::factory()->create(['feed_id' => $other->feed_id, 'title' => 'Vue two', 'sort_at' => now()->subHours(2)]);
    $last = FeedItem::factory()->create(['feed_id' => $inCategory->feed_id, 'title' => 'Vue three', 'sort_at' => now()->subDays(2)]);
    $this->actingAs($user);

    expect(followArticles($first, 'next', ['list' => 'search', 'search' => 'vue']))->toBe(['Vue one', 'Vue two', 'Vue three'])
        ->and(followArticles($last, 'previous', ['list' => 'search', 'search' => 'vue']))->toBe(['Vue three', 'Vue two', 'Vue one'])
        ->and(followArticles($first, 'next', ['list' => 'search', 'search' => 'vue', 'in' => 'category', 'id' => $category->id]))->toBe(['Vue one', 'Vue three'])
        ->and(followArticles($first, 'next', ['list' => 'search', 'search' => 'vue', 'period' => 'day']))->toBe(['Vue one', 'Vue two']);
});

test('the way back to a search has the same address as the search', function (array $query) {
    $user = User::factory()->create();
    $subscription = Subscription::factory()->for($user)->for(Category::factory()->for($user))->create();
    $item = FeedItem::factory()->create(['feed_id' => $subscription->feed_id]);
    $query = ['search' => 'two words & more', ...$query, ...(($query['in'] ?? null) === 'category' ? ['id' => $subscription->category_id] : [])];
    $this->actingAs($user);

    $url = $this->get(route('search', $query))->inertiaPage()['url'];

    $this->get(route('items.show', ['item' => $item, 'list' => 'search', ...$query]))->assertInertia(fn (Assert $page) => $page
        ->where('list.type', 'search')
        ->where('list.url', $url));
})->with([
    'only text' => [[]],
    'category and period' => [['in' => 'category', 'period' => 'week']],
]);

test('an article falls back to all items without a search or outside its feeds', function (string $search, string $in) {
    $user = User::factory()->create();
    [$subscription, $other] = Subscription::factory()->count(2)->for($user)->create();
    $item = FeedItem::factory()->create(['feed_id' => $subscription->feed_id]);
    $id = $in === 'feed' ? $other->id : null;

    $this->actingAs($user)->get(route('items.show', ['item' => $item, 'list' => 'search', 'search' => $search, 'in' => $in, 'id' => $id]))
        ->assertInertia(fn (Assert $page) => $page->where('list.type', 'all')->where('list.url', '/dashboard'));
})->with([
    'empty search' => ['', 'all'],
    'another feed' => ['vue', 'feed'],
]);
