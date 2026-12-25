<?php

namespace App\Actions\Feeds;

use App\Models\Feed;
use Illuminate\Support\Collection;

class LoadStarterFeeds
{
    /**
     * Get the curated feeds by their address in the configuration, and create the ones that are missing.
     *
     * A feed keeps its configured address in "starter_url", so it is still recognized after it moves.
     *
     * @return Collection<string, Feed>
     */
    public function handle(): Collection
    {
        /** @var Collection<int, array{title: string, url: string, site_url: string}> $starters */
        $starters = collect(config()->array('feeds.starter'))->flatten(1);
        $feeds = Feed::query()->starter()->get()->keyBy('starter_url');

        return $starters->mapWithKeys(function (array $starter) use ($feeds): array {
            $feed = $feeds->get($starter['url']);

            if ($feed === null) {
                $feed = Feed::firstOrCreate(['url' => $starter['url']], $starter);
                $feed->update(['starter_url' => $starter['url']]);
            }

            return [$starter['url'] => $feed];
        });
    }
}
