<?php

use App\Models\Category;
use App\Models\FeedItem;
use App\Models\ItemRead;
use App\Models\Subscription;
use App\Models\User;

/**
 * Create a subscription with one unread item.
 *
 * @param  array<string, mixed>  $attributes
 */
function subscriptionWithItem(User $user, array $attributes = []): Subscription
{
    $subscription = Subscription::factory()->for($user)->create($attributes);
    FeedItem::factory()->create(['feed_id' => $subscription->feed_id]);

    return $subscription;
}

/**
 * @return list<int>
 */
function readFeedIds(User $user): array
{
    return FeedItem::whereHas('reads', fn ($query) => $query->where('user_id', $user->id))->orderBy('feed_id')->pluck('feed_id')->all();
}

test('everything can be marked as read', function () {
    $user = User::factory()->create();
    $first = subscriptionWithItem($user);
    $second = subscriptionWithItem($user);
    subscriptionWithItem(User::factory()->create());

    $this->actingAs($user)->from(route('dashboard'))
        ->post(route('read-batches.store'), ['type' => 'all', 'through' => FeedItem::max('id')])
        ->assertRedirect(route('dashboard'))
        ->assertInertiaFlash('toast.message', '2 articles marked as read.');

    expect(readFeedIds($user))->toBe([$first->feed_id, $second->feed_id])
        ->and(ItemRead::count())->toBe(2);
});

test('one category, feed or the uncategorized feeds can be marked as read', function (string $type) {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create();
    $subscriptions = [
        'category' => subscriptionWithItem($user, ['category_id' => $category->id]),
        'uncategorized' => subscriptionWithItem($user),
        'feed' => subscriptionWithItem($user, ['category_id' => Category::factory()->for($user)->create()->id]),
    ];
    $id = ['category' => $category->id, 'uncategorized' => null, 'feed' => $subscriptions['feed']->id][$type];

    $this->actingAs($user)->post(route('read-batches.store'), ['type' => $type, 'id' => $id, 'through' => FeedItem::max('id')]);

    expect(readFeedIds($user))->toBe([$subscriptions[$type]->feed_id]);
})->with(['category', 'uncategorized', 'feed']);

test('items that arrived after the page was opened stay unread', function () {
    $user = User::factory()->create();
    $subscription = subscriptionWithItem($user);
    $through = FeedItem::max('id');
    $late = FeedItem::factory()->create(['feed_id' => $subscription->feed_id]);

    $this->actingAs($user)->post(route('read-batches.store'), ['type' => 'all', 'through' => $through]);

    expect(FeedItem::unreadBy($user)->sole()->id)->toBe($late->id);
});

test('categories and feeds of other users are not marked', function (string $type) {
    $other = User::factory()->create();
    $category = Category::factory()->for($other)->create();
    $subscription = subscriptionWithItem($other, ['category_id' => $category->id]);

    $this->actingAs(User::factory()->create())->post(route('read-batches.store'), [
        'type' => $type, 'id' => $type === 'feed' ? $subscription->id : $category->id, 'through' => FeedItem::max('id'),
    ])->assertRedirect();

    $this->assertDatabaseEmpty(ItemRead::class);
})->with(['category', 'feed']);

test('marking as read can be undone without affecting earlier reads', function () {
    $user = User::factory()->create();
    $subscription = subscriptionWithItem($user);
    $alreadyRead = FeedItem::factory()->readBy($user)->create(['feed_id' => $subscription->feed_id]);
    $this->actingAs($user)->post(route('read-batches.store'), ['type' => 'all', 'through' => FeedItem::max('id')]);
    $batch = ItemRead::whereNotNull('batch_id')->value('batch_id');

    $this->actingAs(User::factory()->create())->delete(route('read-batches.destroy', $batch));
    $this->assertDatabaseCount(ItemRead::class, 2);

    $this->actingAs($user)->delete(route('read-batches.destroy', $batch))->assertRedirect();
    expect(ItemRead::sole()->feed_item_id)->toBe($alreadyRead->id);
});

test('undoing tells which of the shown items are unread again', function () {
    $user = User::factory()->create();
    $subscription = subscriptionWithItem($user);
    $shown = FeedItem::sole();
    $alreadyRead = FeedItem::factory()->readBy($user)->create(['feed_id' => $subscription->feed_id]);
    FeedItem::factory()->create(['feed_id' => $subscription->feed_id]);
    $this->actingAs($user)->post(route('read-batches.store'), ['type' => 'all', 'through' => FeedItem::max('id')]);
    $batch = ItemRead::whereNotNull('batch_id')->value('batch_id');

    $this->delete(route('read-batches.destroy', $batch), ['items' => [$shown->id, $alreadyRead->id]])
        ->assertInertiaFlash('unreadItemIds', [$shown->id])
        ->assertInertiaFlash('toast.message', '2 articles marked as unread.');
});

test('a category or feed needs an id', function () {
    $this->actingAs(User::factory()->create())
        ->post(route('read-batches.store'), ['type' => 'category', 'through' => 1])
        ->assertSessionHasErrors('id');
});
