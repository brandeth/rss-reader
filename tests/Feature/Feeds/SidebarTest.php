<?php

use App\Enums\FeedStatus;
use App\Models\Category;
use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\Subscription;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('the sidebar lists categories in order with unread counts', function () {
    $user = User::factory()->create();
    $second = Category::factory()->for($user)->create(['name' => 'Second', 'position' => 2]);
    Category::factory()->for($user)->create(['name' => 'First', 'position' => 1]);
    $categorized = Subscription::factory()->for($user)->for($second)->create();
    $uncategorized = Subscription::factory()->for($user)->create(['custom_title' => 'Loose']);
    FeedItem::factory()->count(2)->create(['feed_id' => $categorized->feed_id]);
    FeedItem::factory()->readBy($user)->create(['feed_id' => $categorized->feed_id]);
    FeedItem::factory()->create(['feed_id' => $uncategorized->feed_id]);

    $this->actingAs($user)->get(route('digest'))->assertInertia(fn (Assert $page) => $page
        ->where('sidebar.unreadCount', 3)
        ->where('sidebar.categories.0.name', 'First')
        ->where('sidebar.categories.0.unreadCount', 0)
        ->where('sidebar.categories.1.unreadCount', 2)
        ->where('sidebar.categories.1.feeds.0.unreadCount', 2)
        ->where('sidebar.uncategorized.feeds.0.title', 'Loose'));
});

test('unread counts leave out what the user read and feeds they do not follow', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $subscription = Subscription::factory()->for($user)->create(['custom_title' => 'Followed']);
    $finished = Subscription::factory()->for($user)->create(['custom_title' => 'Finished']);
    FeedItem::factory()->readBy($otherUser)->create(['feed_id' => $subscription->feed_id]);
    FeedItem::factory()->readBy($user)->create(['feed_id' => $finished->feed_id]);
    FeedItem::factory()->create(['feed_id' => Subscription::factory()->for($otherUser)->create()->feed_id]);

    $this->actingAs($user)->get(route('digest'))->assertInertia(fn (Assert $page) => $page
        ->where('sidebar.unreadCount', 1)
        ->where('sidebar.uncategorized.unreadCount', 1)
        ->where('sidebar.uncategorized.feeds.0.title', 'Finished')
        ->where('sidebar.uncategorized.feeds.0.unreadCount', 0)
        ->where('sidebar.uncategorized.feeds.1.unreadCount', 1));
});

test('feed health is reported', function (FeedStatus $status, int $daysSinceLatest, string $health, int $problems) {
    $user = User::factory()->create();
    $feed = Feed::factory()->has(Subscription::factory()->for($user))->create(['status' => $status]);
    FeedItem::factory()->for($feed)->create(['sort_at' => now()->subDays($daysSinceLatest)]);

    $this->actingAs($user)->get(route('digest'))->assertInertia(fn (Assert $page) => $page
        ->where('sidebar.uncategorized.feeds.0.health', $health)
        ->where('sidebar.problemCount', $problems));
})->with([
    'pending' => [FeedStatus::Pending, 0, 'pending', 0],
    'healthy' => [FeedStatus::Active, 29, 'healthy', 0],
    'quiet' => [FeedStatus::Active, 31, 'quiet', 0],
    'error' => [FeedStatus::Error, 31, 'error', 1],
    'dead' => [FeedStatus::Dead, 0, 'dead', 1],
]);

test('feeds use their own icon or the icon of their website', function (?string $iconUrl, ?string $siteUrl, string $expected) {
    $feed = Feed::factory()->make(['url' => 'https://feeds.example.com/x.xml', 'icon_url' => $iconUrl, 'site_url' => $siteUrl]);

    expect($feed->iconSource())->toBe($expected);
})->with([
    'own icon' => ['https://example.com/icon.png', 'https://example.com/blog', 'https://example.com/icon.png'],
    'website' => [null, 'https://example.com/blog?x=1', 'https://example.com/favicon.ico'],
    'feed address' => [null, null, 'https://feeds.example.com/favicon.ico'],
]);
