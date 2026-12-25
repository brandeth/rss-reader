<?php

use App\Actions\Feeds\HostResolver;
use App\Enums\FeedError;
use App\Enums\FeedStatus;
use App\Jobs\RefreshFeedJob;
use App\Models\Feed;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

use function Pest\Laravel\mock;

beforeEach(function () {
    Http::preventStrayRequests();

    mock(HostResolver::class)->shouldReceive('resolve')->andReturn(['93.184.216.34']);
});

test('refreshing queues the feeds of the user that were not just checked', function () {
    Queue::fake();
    $user = User::factory()->create();
    $due = Feed::factory()->has(Subscription::factory()->for($user))->create(['last_attempted_at' => now()->subMinutes(2)]);
    Feed::factory()->has(Subscription::factory()->for($user))->create(['last_attempted_at' => now()->subSeconds(30)]);
    Feed::factory()->has(Subscription::factory())->create(['last_attempted_at' => null]);

    $this->actingAs($user)->post(route('subscriptions.refresh-all'))
        ->assertRedirect()
        ->assertInertiaFlash('toast.message', 'Checking 1 feed for new articles.');

    Queue::assertPushedTimes(RefreshFeedJob::class, 1);
    Queue::assertPushed(RefreshFeedJob::class, fn (RefreshFeedJob $job): bool => $job->feed->is($due));
});

test('a failing feed can be retried and recovers', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->create(['url' => 'https://example.com/feed', 'status' => FeedStatus::Dead, 'last_error' => FeedError::NotFound]);
    $subscription = Subscription::factory()->for($user)->for($feed)->create(['custom_title' => 'Mine']);
    Http::fake(['https://example.com/feed' => Http::response('<rss version="2.0"><channel><title>Example</title></channel></rss>')]);

    $this->actingAs($user)->post(route('subscriptions.refresh', $subscription))
        ->assertInertiaFlash('toast.message', '“Mine” is up to date.');

    expect($feed->refresh())->status->toBe(FeedStatus::Active)->last_error->toBeNull();
});

test('a retry that fails explains the problem', function () {
    $user = User::factory()->create();
    $feed = Feed::factory()->create(['url' => 'https://example.com/feed']);
    $subscription = Subscription::factory()->for($user)->for($feed)->create();
    Http::fake(['https://example.com/feed' => Http::response('', 404)]);

    $this->actingAs($user)->post(route('subscriptions.refresh', $subscription))
        ->assertInertiaFlash('toast', ['type' => 'error', 'message' => FeedError::NotFound->message()]);
});

test('feeds of other users cannot be refreshed', function () {
    $subscription = Subscription::factory()->create();

    $this->actingAs(User::factory()->create())->post(route('subscriptions.refresh', $subscription))->assertNotFound();

    Http::assertNothingSent();
});
