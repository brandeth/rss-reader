<?php

namespace App\Actions\Feeds;

use App\Models\Feed;
use Illuminate\Support\Collection;

/**
 * @phpstan-import-type CuratedFeed from FeedCatalogue
 */
class LoadCuratedFeeds
{
    public function __construct(private FeedCatalogue $catalogue) {}

    /**
     * Get curated feeds by their address in the configuration, and create the ones that are missing.
     *
     * A feed keeps its configured address in "starter_url", so it is still recognized after it moves.
     *
     * @param  Collection<int, CuratedFeed>|null  $curated  The starter feeds when left out.
     * @return Collection<string, Feed>
     */
    public function handle(?Collection $curated = null): Collection
    {
        $curated ??= $this->catalogue->starters();
        $feeds = Feed::query()->whereIn('starter_url', $curated->pluck('url'))->get()->keyBy('starter_url');

        return $curated->mapWithKeys(function (array $attributes) use ($feeds): array {
            $feed = $feeds->get($attributes['url']);

            if ($feed === null) {
                $feed = Feed::firstOrCreate(['url' => $attributes['url']], $attributes);
                $feed->update(['starter_url' => $attributes['url']]);
            }

            return [$attributes['url'] => $feed];
        });
    }
}
