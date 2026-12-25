<?php

use App\Actions\Feeds\LoadStarterFeeds;
use App\Models\Feed;
use App\Models\FeedItem;
use Inertia\Testing\AssertableInertia as Assert;

test('the home page works before any feed is loaded', function () {
    $this->get(route('home'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('welcome')
        ->has('articles', 0)
        ->has('categories', 5)
        ->where('categories.0.name', 'Frontend')
        ->has('categories.0.feeds', 6));
});

test('the home page shows the newest article of each starter feed', function () {
    $starters = app(LoadStarterFeeds::class)->handle();
    $css = $starters['https://css-tricks.com/feed/'];
    FeedItem::factory()->for($css)->create(['title' => 'Older', 'sort_at' => now()->subDays(3)]);
    FeedItem::factory()->for($css)->create(['title' => 'Newer', 'sort_at' => now()->subDays(2)]);
    FeedItem::factory()->for($starters['https://sidebar.io/feed.xml'])->create(['title' => 'Newest', 'sort_at' => now()->subDay()]);

    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page
        ->has('articles', 2)
        ->where('articles.0.title', 'Newest')
        ->where('articles.0.category', 'Design')
        ->where('articles.1.title', 'Newer')
        ->where('articles.1.source', 'CSS-Tricks'));
});

test('articles show up as soon as the first feed is loaded', function () {
    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->has('articles', 0));
    $feed = app(LoadStarterFeeds::class)->handle()['https://css-tricks.com/feed/'];
    FeedItem::factory()->for($feed)->create();

    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->has('articles', 1));
});

test('the home page does not show feeds that users added', function () {
    FeedItem::factory()->for(Feed::factory())->create();

    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->has('articles', 0));
});
