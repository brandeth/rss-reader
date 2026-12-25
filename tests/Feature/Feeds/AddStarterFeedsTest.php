<?php

use App\Actions\Feeds\AddStarterFeeds;
use App\Models\Feed;
use App\Models\User;

test('starter feeds are added in their categories and shared between users', function () {
    [$first, $second] = User::factory()->count(2)->create();

    app(AddStarterFeeds::class)->handle($first);
    app(AddStarterFeeds::class)->handle($second);

    expect(Feed::count())->toBe(19);
    expect($second->categories()->orderBy('position')->withCount('subscriptions')->pluck('subscriptions_count', 'name')->all())
        ->toBe(['Frontend' => 6, 'Design' => 5, 'Backend & DevOps' => 4, 'General Tech' => 2, 'AI & ML' => 2]);
});

test('adding starter feeds again keeps the changes a user made', function () {
    $user = User::factory()->create();
    app(AddStarterFeeds::class)->handle($user);
    $subscription = $user->subscriptions()->firstOrFail();
    $subscription->update(['category_id' => null, 'custom_title' => 'Mine']);

    app(AddStarterFeeds::class)->handle($user);

    expect($user->subscriptions()->count())->toBe(19)
        ->and($subscription->fresh())
        ->category_id->toBeNull()
        ->custom_title->toBe('Mine');
});
