<?php

use App\Actions\Feeds\AddStarterFeeds;
use App\Actions\Feeds\Unsubscribe;
use App\Jobs\RefreshFeedJob;
use App\Models\Feed;
use App\Models\User;
use Illuminate\Support\Facades\Queue;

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

test('a starter feed that moved to another address is not added twice', function () {
    app(AddStarterFeeds::class)->handle(User::factory()->create());
    Feed::where('url', 'https://css-tricks.com/feed/')->sole()->update(['url' => 'https://css-tricks.com/new-feed/']);

    app(AddStarterFeeds::class)->handle(User::factory()->create());

    expect(Feed::count())->toBe(19);
});

test('a starter feed that a user had already added is reused', function () {
    $feed = Feed::factory()->create(['url' => 'https://css-tricks.com/feed/']);

    app(AddStarterFeeds::class)->handle(User::factory()->create());

    expect(Feed::count())->toBe(19)
        ->and($feed->fresh()?->starter_url)->toBe('https://css-tricks.com/feed/');
});

test('starter feeds are created and refreshed when nobody follows them', function () {
    Queue::fake();

    $this->artisan('feeds:refresh')->assertSuccessful();

    Queue::assertPushed(RefreshFeedJob::class, 19);
});

test('starter feeds are kept when their last follower leaves', function () {
    $user = User::factory()->create();
    app(AddStarterFeeds::class)->handle($user);

    app(Unsubscribe::class)->handle($user->subscriptions()->firstOrFail());

    expect($user->subscriptions()->count())->toBe(18)
        ->and(Feed::count())->toBe(19);
});
