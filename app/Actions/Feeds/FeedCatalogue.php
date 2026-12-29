<?php

namespace App\Actions\Feeds;

use App\Models\Feed;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * The curated feeds that readers can choose from without knowing an address.
 *
 * @phpstan-type CuratedFeed array{title: string, url: string, site_url: string, description: string}
 */
class FeedCatalogue
{
    /**
     * Get the starter and suggested feeds by category.
     *
     * @return Collection<string, list<CuratedFeed>>
     */
    public function categories(): Collection
    {
        /** @var array<string, list<CuratedFeed>> $feeds */
        $feeds = array_merge_recursive(config()->array('feeds.starter'), config()->array('feeds.suggested'));

        return collect($feeds);
    }

    /**
     * Get the feeds that guests start with.
     *
     * @return Collection<int, CuratedFeed>
     */
    public function starters(): Collection
    {
        /** @var array<string, list<CuratedFeed>> $feeds */
        $feeds = config()->array('feeds.starter');

        return collect($feeds)->flatten(1);
    }

    /**
     * Get the addresses of all feeds, which identify them.
     *
     * @return list<string>
     */
    public function urls(): array
    {
        return array_values($this->categories()->flatten(1)->pluck('url')->all());
    }

    /**
     * Describe the feeds for a user, with the subscriptions they already have.
     *
     * @return list<array{name: string, feeds: list<array{url: string, siteUrl: string, title: string, description: string, iconUrl: string, subscriptionId: int|null}>}>
     */
    public function topicsFor(User $user): array
    {
        $subscriptions = $user->subscriptions()->with('feed')->get();
        $followed = $subscriptions->keyBy(fn (Subscription $subscription): string => $subscription->feed->url)
            ->union($subscriptions->keyBy(fn (Subscription $subscription): string => (string) $subscription->feed->starter_url));

        return array_values($this->categories()->map(fn (array $feeds, string $name): array => [
            'name' => $name,
            'feeds' => array_map(fn (array $feed): array => [
                'url' => $feed['url'],
                'siteUrl' => $feed['site_url'],
                'title' => $feed['title'],
                'description' => $feed['description'],
                'iconUrl' => (new Feed($feed))->iconUrl(),
                'subscriptionId' => $followed->get($feed['url'])?->id,
            ], $feeds),
        ])->all());
    }
}
