<?php

use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\Subscription;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('visitors cannot save a layout', function () {
    $this->put(route('layout.update'), ['layout' => 'cards'])->assertRedirect(route('login'));
});

test('new users start with the list layout', function () {
    $this->actingAs(User::factory()->create())->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('auth.user.layout', 'list'));
});

test('the layout is saved for the next visit', function (User $user) {
    $this->actingAs($user)->from(route('dashboard'))
        ->put(route('layout.update'), ['layout' => 'cards'])
        ->assertRedirect(route('dashboard'));

    $this->actingAs($user->fresh())->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('auth.user.layout', 'cards'));
})->with([
    'member' => fn () => User::factory()->create(),
    'guest' => fn () => User::factory()->guest()->create(),
]);

test('an unknown layout is rejected', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->put(route('layout.update'), ['layout' => 'newspaper'])->assertSessionHasErrors('layout');

    expect($user->fresh()->layout->value)->toBe('list');
});

test('items include their picture', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create();
    FeedItem::factory()->for($feed)->create(['image_url' => 'https://example.com/a.jpg']);

    $this->actingAs($user)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('items.data.0.imageUrl', 'https://example.com/a.jpg'));
});
