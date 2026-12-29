<?php

use App\Jobs\RefreshFeedJob;
use App\Models\Category;
use App\Models\Feed;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Queue::fake();
    config([
        'feeds.starter' => ['Design' => [
            ['title' => 'Starter', 'url' => 'https://starter.test/feed', 'site_url' => 'https://starter.test/', 'description' => 'First'],
        ]],
        'feeds.suggested' => [
            'Design' => [['title' => 'More', 'url' => 'https://more.test/feed', 'site_url' => 'https://more.test/', 'description' => 'Second']],
            'Tech' => [['title' => 'Other', 'url' => 'https://other.test/feed', 'site_url' => 'https://other.test/', 'description' => 'Third']],
        ],
    ]);
});

test('visitors cannot use suggestions', function () {
    $this->get(route('discover'))->assertRedirect(route('login'));
    $this->post(route('discover.store'), ['feeds' => ['https://more.test/feed']])->assertRedirect(route('login'));
});

test('suggestions are grouped by topic and show which feeds are followed', function () {
    $user = User::factory()->create();
    Subscription::factory()->for(Feed::factory()->state(['url' => 'https://more.test/feed']))->create();
    $added = Subscription::factory()->for($user)->for(Feed::factory()->state(['url' => 'https://other.test/feed']))->create();
    $moved = Subscription::factory()->for($user)
        ->for(Feed::factory()->state(['url' => 'https://starter.test/new', 'starter_url' => 'https://starter.test/feed']))->create();

    $this->actingAs($user)->get(route('discover'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('discover')
        ->has('topics', 2)
        ->where('topics.0.name', 'Design')
        ->has('topics.0.feeds', 2)
        ->where('topics.0.feeds.0.subscriptionId', $moved->id)
        ->where('topics.0.feeds.1.title', 'More')
        ->where('topics.0.feeds.1.siteUrl', 'https://more.test/')
        ->where('topics.0.feeds.1.subscriptionId', null)
        ->where('topics.1.feeds.0.subscriptionId', $added->id));
});

test('a suggested feed is followed in its category and fetched', function () {
    $user = User::factory()->create();
    $category = Category::factory()->for($user)->create(['name' => 'Design']);

    $this->actingAs($user)->from(route('discover'))
        ->post(route('discover.store'), ['feeds' => ['https://more.test/feed']])
        ->assertRedirect(route('discover'))
        ->assertInertiaFlash('toast.message', 'You now follow 1 more feed.');

    expect($user->subscriptions()->sole())
        ->category_id->toBe($category->id)
        ->title()->toBe('More')
        ->and(Feed::sole()->starter_url)->toBe('https://more.test/feed');
    Queue::assertPushed(RefreshFeedJob::class, 1);
});

test('new categories come after the ones a user has', function () {
    $user = User::factory()->create();
    Category::factory()->for($user)->create(['name' => 'Mine', 'position' => 4]);

    $this->actingAs($user)->post(route('discover.store'), ['feeds' => ['https://more.test/feed', 'https://other.test/feed']]);

    expect($user->categories()->orderBy('position')->pluck('name')->all())->toBe(['Mine', 'Design', 'Tech']);
});

test('following a feed again changes nothing', function () {
    $user = User::factory()->create();
    $subscription = Subscription::factory()->for($user)
        ->for(Feed::factory()->state(['url' => 'https://more.test/feed', 'last_attempted_at' => now()]))
        ->create(['custom_title' => 'Mine', 'category_id' => null]);

    $this->actingAs($user)->post(route('discover.store'), ['feeds' => ['https://more.test/feed']])
        ->assertInertiaFlash('toast.message', 'You already follow these feeds.');

    expect($user->subscriptions()->sole()->is($subscription))->toBeTrue()
        ->and($subscription->fresh())->custom_title->toBe('Mine')->category_id->toBeNull()
        ->and($user->categories()->count())->toBe(0);
    Queue::assertNothingPushed();
});

test('only suggested feeds can be followed this way', function (array $feeds, string $error) {
    $user = User::factory()->create();

    $this->actingAs($user)->post(route('discover.store'), ['feeds' => $feeds])->assertSessionHasErrors($error);

    expect(Feed::count())->toBe(0);
})->with([
    'other address' => [['https://more.test/feed', 'http://localhost/feed'], 'feeds.1'],
    'nothing' => [[], 'feeds'],
]);

test('the real catalogue has no duplicate or incomplete feeds', function () {
    $config = require config_path('feeds.php');
    $feeds = collect($config['starter'])->flatten(1)->concat(collect($config['suggested'])->flatten(1));

    expect($feeds->pluck('url')->duplicates())->toBeEmpty()
        ->and($feeds->every(fn (array $feed): bool => array_keys($feed) === ['title', 'url', 'site_url', 'description']))->toBeTrue();
});
