<?php

use App\Models\Category;
use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\Subscription;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Get the titles on the search page.
 *
 * @param  array<string, mixed>  $query
 * @return list<string>
 */
function foundTitles(array $query): array
{
    return array_column(test()->get(route('search', $query))->assertOk()->inertiaPage()['props']['items']['data'], 'title');
}

test('a search finds items in every feed the user follows, newest first', function () {
    $user = User::factory()->create();
    [$first, $second] = Feed::factory()->count(2)->has(Subscription::factory()->for($user))->create();
    FeedItem::factory()->for($first)->create(['title' => 'React patterns', 'sort_at' => now()->subYears(2)]);
    FeedItem::factory()->for($second)->create(['title' => 'Hooks', 'summary' => 'Written for react', 'sort_at' => now()]);
    FeedItem::factory()->for($second)->create(['title' => 'Vue', 'summary' => null]);
    FeedItem::factory()->create(['title' => 'React, not followed']);

    $this->actingAs($user)->get(route('search', ['search' => ' React ']))->assertInertia(fn (Assert $page) => $page
        ->where('search', 'React')
        ->where('total', 2)
        ->has('items.data', 2)
        ->where('items.data.0.title', 'Hooks')
        ->where('items.data.1.title', 'React patterns'));
});

test('nothing is listed without a search', function () {
    $user = User::factory()->create();
    FeedItem::factory()->for(Feed::factory()->has(Subscription::factory()->for($user)))->create();

    $this->actingAs($user)->get(route('search', ['search' => '  ', 'period' => 'year']))->assertInertia(fn (Assert $page) => $page
        ->where('total', 0)
        ->has('items.data', 0));
});

test('a search can be limited to a category or feed', function (string $in, array $titles) {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create();
    $inCategory = Subscription::factory()->for($user)->for($category)->create();
    $alsoInCategory = Subscription::factory()->for($user)->for($category)->create();
    $uncategorized = Subscription::factory()->for($user)->create(['category_id' => null]);
    FeedItem::factory()->create(['feed_id' => $inCategory->feed_id, 'title' => 'React one', 'sort_at' => now()]);
    FeedItem::factory()->create(['feed_id' => $alsoInCategory->feed_id, 'title' => 'React two', 'sort_at' => now()->subDay()]);
    FeedItem::factory()->create(['feed_id' => $uncategorized->feed_id, 'title' => 'React three', 'sort_at' => now()->subWeek()]);
    $id = ['category' => $category->id, 'feed' => $alsoInCategory->id][$in] ?? null;
    $this->actingAs($user);

    expect(foundTitles(['search' => 'react', 'in' => $in, 'id' => $id]))->toBe($titles);
})->with([
    'category' => ['category', ['React one', 'React two']],
    'feed' => ['feed', ['React two']],
    'uncategorized' => ['uncategorized', ['React three']],
    'unknown list' => ['unknown', ['React one', 'React two', 'React three']],
]);

test('a category or feed of someone else falls back to all feeds', function (string $in) {
    $user = User::factory()->create();
    $foreign = Subscription::factory()->for(Category::factory())->create();
    FeedItem::factory()->create(['feed_id' => $foreign->feed_id, 'title' => 'React, private']);
    FeedItem::factory()->for(Feed::factory()->has(Subscription::factory()->for($user)))->create(['title' => 'React']);
    $id = $in === 'feed' ? $foreign->id : $foreign->category_id;

    $this->actingAs($user)->get(route('search', ['search' => 'react', 'in' => $in, 'id' => $id]))->assertInertia(fn (Assert $page) => $page
        ->where('scope', ['type' => 'all', 'id' => null])
        ->has('items.data', 1)
        ->where('items.data.0.title', 'React'));
})->with(['category', 'feed']);

test('a search can be limited to a period', function (string $period, array $titles) {
    $this->freezeSecond();
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    FeedItem::factory()->for($feed)->createMany([
        ['title' => 'React today', 'sort_at' => now()->subDay()],
        ['title' => 'React this week', 'sort_at' => now()->subWeek()],
        ['title' => 'React this month', 'sort_at' => now()->subMonthNoOverflow()],
        ['title' => 'React this year', 'sort_at' => now()->subYearNoOverflow()],
        ['title' => 'React long ago', 'sort_at' => now()->subYearNoOverflow()->subSecond()],
    ]);
    $this->actingAs($user);

    expect(foundTitles(['search' => 'react', 'period' => $period]))->toBe($titles);
})->with([
    'day' => ['day', ['React today']],
    'week' => ['week', ['React today', 'React this week']],
    'month' => ['month', ['React today', 'React this week', 'React this month']],
    'year' => ['year', ['React today', 'React this week', 'React this month', 'React this year']],
    'unknown' => ['unknown', ['React today', 'React this week', 'React this month', 'React this year', 'React long ago']],
]);

test('a long list of results continues on the next page', function () {
    $this->freezeSecond();
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    // Items published in the same second must not be skipped or repeated.
    FeedItem::factory()->count(35)->for($feed)->create(['title' => 'React']);
    $this->actingAs($user);

    $first = $this->get(route('search', ['search' => 'react']))->inertiaPage()['props'];
    $second = $this->get(route('search', ['search' => 'react', 'cursor' => $first['items']['meta']['next_cursor']]))->inertiaPage()['props'];
    $ids = [...array_column($first['items']['data'], 'id'), ...array_column($second['items']['data'], 'id')];

    expect($first['total'])->toBe(35)
        ->and($first['items']['data'])->toHaveCount(30)
        ->and(array_unique($ids))->toHaveCount(35);
});
