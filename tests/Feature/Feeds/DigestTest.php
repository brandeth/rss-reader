<?php

use App\Models\Category;
use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\Subscription;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

use function Pest\Laravel\travelTo;

beforeEach(function () {
    travelTo('2026-03-10 12:00:00');
});

/**
 * Create a feed that the user follows, with an item for each number of hours ago.
 *
 * @param  list<int>  $hoursAgo
 */
function followedFeed(User $user, string $title, array $hoursAgo, ?Category $category = null): Feed
{
    $feed = Feed::factory()->create();
    Subscription::factory()->for($user)->for($feed)->create(['custom_title' => $title, 'category_id' => $category?->id]);

    foreach ($hoursAgo as $hours) {
        FeedItem::factory()->for($feed)->create(['title' => "{$title} {$hours}h", 'sort_at' => now()->subHours($hours)]);
    }

    return $feed;
}

test('visitors cannot see a digest', function () {
    $this->get(route('digest'))->assertRedirect(route('login'));
});

test('the digest covers the last day or week', function (array $query, string $period, array $titles) {
    $user = User::factory()->create();
    followedFeed($user, 'Blog', [2, 23]);
    followedFeed($user, 'Other', [25, 24 * 8]);
    FeedItem::factory()->create(['title' => 'Not followed']);

    $this->actingAs($user)->get(route('digest', $query))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('digest')
        ->where('period', $period)
        ->where('sections.0.items', fn ($items) => $items->pluck('title')->sort()->values()->all() === $titles));
})->with([
    'today' => [[], 'day', ['Blog 23h', 'Blog 2h']],
    'this week' => [['period' => 'week'], 'week', ['Blog 23h', 'Blog 2h', 'Other 25h']],
    'unknown period' => [['period' => 'year'], 'day', ['Blog 23h', 'Blog 2h']],
]);

test('busy feeds do not hide quiet ones', function () {
    $user = User::factory()->create();
    followedFeed($user, 'Busy', range(1, 20));
    followedFeed($user, 'Quiet', [22]);

    $this->actingAs($user)->get(route('digest'))->assertInertia(fn (Assert $page) => $page
        ->where('sections.0.total', 21)
        ->has('sections.0.items', 3)
        ->where('sections.0.items.0.title', 'Quiet 22h')
        ->where('sections.0.items.1.title', 'Busy 1h')
        ->where('sections.0.items.2.title', 'Busy 2h'));
});

test('a section does not grow with the number of feeds', function () {
    $user = User::factory()->create();
    $categories = Category::factory()->for($user)->count(3)->sequence(['position' => 1], ['position' => 2], ['position' => 3])->create();

    foreach ($categories as $category) {
        foreach (range(1, 7) as $number) {
            followedFeed($user, "Feed {$number}", [$number], $category);
        }
    }

    $this->actingAs($user)->get(route('digest'))->assertInertia(fn (Assert $page) => $page
        ->has('sections', 3)
        ->has('sections.0.items', 5)
        ->where('sections.0.total', 7));
});

test('sections follow the order of the categories', function () {
    $user = User::factory()->create();
    followedFeed($user, 'None', [1]);
    followedFeed($user, 'Second', [1], Category::factory()->for($user)->create(['name' => 'B', 'position' => 2]));
    followedFeed($user, 'First', [1], Category::factory()->for($user)->create(['name' => 'A', 'position' => 1]));

    $this->actingAs($user)->get(route('digest'))->assertInertia(fn (Assert $page) => $page
        ->where('sections.0.name', 'A')
        ->where('sections.1.name', 'B')
        ->where('sections.2.name', 'Uncategorized')
        ->where('sections.2.id', null));
});

test('each item says why it was picked', function (array $hoursAgo, string $period, string $reason) {
    $user = User::factory()->create();
    followedFeed($user, 'Blog', $hoursAgo);

    $this->actingAs($user)->get(route('digest', ['period' => $period]))->assertInertia(fn (Assert $page) => $page
        ->where('sections.0.items.0.reason', $reason));
})->with([
    'after a long silence' => [[1, 1 + 24 * 21], 'day', 'First post in 3 weeks'],
    'single post today' => [[1, 48], 'day', 'Only post today'],
    'single post without history' => [[1], 'week', 'Only post this week'],
    'several posts' => [[1, 2, 3], 'week', '3 posts this week'],
]);

test('read items stay in the digest', function () {
    $user = User::factory()->create();
    $feed = followedFeed($user, 'Blog', []);
    FeedItem::factory()->for($feed)->readBy($user)->create(['sort_at' => now()->subHour()]);

    $this->actingAs($user)->get(route('digest'))->assertInertia(fn (Assert $page) => $page
        ->where('sections.0.items.0.isRead', true));
});

test('the digest is empty without recent items', function (?array $hoursAgo, bool $followsFeeds) {
    $user = User::factory()->create();

    if ($hoursAgo !== null) {
        followedFeed($user, 'Blog', $hoursAgo);
    }

    $this->actingAs($user)->get(route('digest'))->assertInertia(fn (Assert $page) => $page
        ->has('sections', 0)
        ->where('followsFeeds', $followsFeeds));
})->with([
    'no feeds' => [null, false],
    'quiet feeds' => [[100], true],
]);

test('the reader goes through the digest in its own order', function () {
    $user = User::factory()->create();
    followedFeed($user, 'Busy', [1, 2, 3]);
    followedFeed($user, 'Quiet', [22]);
    $item = FeedItem::where('title', 'Busy 1h')->sole();

    $this->actingAs($user)->get(route('items.show', ['item' => $item, 'list' => 'digest', 'period' => 'week']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('list.title', 'Digest')
            ->where('list.url', '/digest?period=week')
            ->where('list.period', 'week')
            ->where('previous.title', 'Quiet 22h')
            ->where('next.title', 'Busy 2h'));
});

test('an article that left the digest can still be read', function () {
    $user = User::factory()->create();
    followedFeed($user, 'Blog', [30]);

    $this->actingAs($user)->get(route('items.show', ['item' => FeedItem::sole(), 'list' => 'digest']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('list.url', '/digest')
            ->where('previous', null)
            ->where('next', null));
});
