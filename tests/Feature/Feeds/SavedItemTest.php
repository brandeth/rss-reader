<?php

use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\SavedItem;
use App\Models\Subscription;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Get the titles on the page of saved items.
 *
 * @param  array<string, mixed>  $query
 * @return list<string>
 */
function savedTitles(array $query = []): array
{
    return array_column(test()->get(route('saved', $query))->assertOk()->inertiaPage()['props']['items']['data'], 'title');
}

test('an item can be saved and removed again', function () {
    $user = User::factory()->create();
    $item = FeedItem::factory()->for(Feed::factory()->has(Subscription::factory()->for($user)))->create();
    $this->actingAs($user)->from(route('dashboard'));

    $this->put(route('items.save', $item))->assertRedirect(route('dashboard'));
    $this->assertDatabaseHas(SavedItem::class, ['user_id' => $user->id, 'feed_item_id' => $item->id]);

    $this->delete(route('items.unsave', $item))->assertRedirect(route('dashboard'));
    $this->assertDatabaseEmpty(SavedItem::class);
});

test('saving an item again keeps the date it was first saved', function () {
    $user = User::factory()->create();
    $item = FeedItem::factory()
        ->for(Feed::factory()->has(Subscription::factory()->for($user)))
        ->savedBy($user, now()->subWeek()->startOfDay())
        ->create();

    $this->actingAs($user)->put(route('items.save', $item))->assertRedirect();

    expect(SavedItem::sole()->saved_at->equalTo(now()->subWeek()->startOfDay()))->toBeTrue();
});

test('removing a saved item keeps it saved for other users', function () {
    [$user, $other] = User::factory()->count(2)->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    $item = FeedItem::factory()->for($feed)->savedBy($user)->savedBy($other)->create();

    $this->actingAs($user)->delete(route('items.unsave', $item));

    expect(SavedItem::sole()->user_id)->toBe($other->id);
});

test('saving items from feeds the user does not follow returns 404', function () {
    $item = FeedItem::factory()->create();
    $this->actingAs(User::factory()->create());

    $this->put(route('items.save', $item))->assertNotFound();
    $this->delete(route('items.unsave', $item))->assertNotFound();
    $this->assertDatabaseEmpty(SavedItem::class);
});

test('saved items are listed by the date they were saved or published', function () {
    [$user, $other] = User::factory()->count(2)->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    FeedItem::factory()->for($feed)->savedBy($user, now()->subDay())->create(['title' => 'New, saved first', 'sort_at' => now()]);
    FeedItem::factory()->for($feed)->savedBy($user, now())->create(['title' => 'Old, saved last', 'sort_at' => now()->subYear()]);
    FeedItem::factory()->for($feed)->savedBy($other)->create(['title' => 'Saved by someone else']);
    $this->actingAs($user);

    expect(savedTitles())->toBe(['Old, saved last', 'New, saved first'])
        ->and(savedTitles(['sort' => 'published']))->toBe(['New, saved first', 'Old, saved last'])
        ->and(savedTitles(['sort' => 'unknown']))->toBe(['Old, saved last', 'New, saved first']);
});

test('a long list of saved items continues on the next page', function (string $sort) {
    $this->freezeSecond();
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    // Items saved in the same second must not be skipped or repeated.
    FeedItem::factory()->count(35)->for($feed)->savedBy($user)->create();
    $this->actingAs($user);

    $first = $this->get(route('saved', ['sort' => $sort]))->inertiaPage();
    $second = $this->get(route('saved', ['sort' => $sort, 'cursor' => $first['props']['items']['meta']['next_cursor']]))->inertiaPage();
    $ids = [...array_column($first['props']['items']['data'], 'id'), ...array_column($second['props']['items']['data'], 'id')];

    expect($first['props']['items']['data'])->toHaveCount(30)
        ->and($ids)->toHaveCount(35)
        ->and(array_unique($ids))->toHaveCount(35);
})->with(['saved', 'published']);

test('a search finds saved items with every word in the title or summary', function (string $search, array $titles) {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    FeedItem::factory()->for($feed)->savedBy($user, now())->create(['title' => 'React patterns', 'summary' => 'About performance']);
    FeedItem::factory()->for($feed)->savedBy($user, now()->subDay())->create(['title' => 'Save 100% of_time', 'summary' => null]);
    FeedItem::factory()->for($feed)->create(['title' => 'React, not saved']);
    $this->actingAs($user);

    expect(savedTitles(['search' => $search]))->toBe($titles);
})->with([
    'any case' => ['REACT', ['React patterns']],
    'words in different places' => ['performance  react', ['React patterns']],
    'one word is missing' => ['react vue', []],
    'percent sign' => ['0%', ['Save 100% of_time']],
    'underscore' => ['f_t', ['Save 100% of_time']],
    'wildcards are not patterns' => ['R%t', []],
    'backslash' => ['\\', []],
    'only spaces' => ['  ', ['React patterns', 'Save 100% of_time']],
]);

test('lists show which items are saved and the sidebar counts them', function () {
    [$user, $other] = User::factory()->count(2)->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    FeedItem::factory()->for($feed)->savedBy($user)->create(['sort_at' => now()]);
    FeedItem::factory()->for($feed)->savedBy($other)->create(['sort_at' => now()->subDay()]);

    $this->actingAs($user)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('items.data.0.isSaved', true)
        ->where('items.data.1.isSaved', false)
        ->where('sidebar.savedCount', 1));
});
