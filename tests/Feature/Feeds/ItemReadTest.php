<?php

use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\ItemRead;
use App\Models\Subscription;
use App\Models\User;

test('an item can be marked as read and unread', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    $item = FeedItem::factory()->for($feed)->create();
    $this->actingAs($user)->from(route('dashboard'));

    $this->put(route('items.read', $item))->assertRedirect(route('dashboard'));
    $this->put(route('items.read', $item))->assertRedirect();
    $this->assertDatabaseCount(ItemRead::class, 1);

    $this->delete(route('items.unread', $item))->assertRedirect();
    $this->assertDatabaseEmpty(ItemRead::class);
});

test('marking an item as unread keeps it read for other users', function () {
    [$user, $other] = User::factory()->count(2)->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    $item = FeedItem::factory()->for($feed)->readBy($user)->readBy($other)->create();

    $this->actingAs($user)->delete(route('items.unread', $item));

    expect(ItemRead::sole()->user_id)->toBe($other->id);
});

test('items from feeds the user does not follow return 404', function () {
    $item = FeedItem::factory()->create();
    $this->actingAs(User::factory()->create());

    $this->put(route('items.read', $item))->assertNotFound();
    $this->delete(route('items.unread', $item))->assertNotFound();
    $this->assertDatabaseEmpty(ItemRead::class);
});
