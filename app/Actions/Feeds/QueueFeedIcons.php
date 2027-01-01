<?php

namespace App\Actions\Feeds;

use App\Jobs\FetchFeedIconJob;
use App\Models\Feed;
use App\Models\FeedIcon;

class QueueFeedIcons
{
    public function __construct(private FeedCatalogue $catalogue) {}

    /**
     * Queue the icons that are due, and delete the ones that no feed uses anymore.
     *
     * The curated feeds are included, because they are shown before anybody follows them.
     */
    public function handle(): void
    {
        $curated = $this->catalogue->iconSources();
        $known = FeedIcon::query()->whereIn('url', $curated)->pluck('url')->all();

        foreach (array_diff($curated, $known) as $url) {
            FeedIcon::firstOrCreate(['url' => $url]);
        }

        foreach (Feed::query()->whereNull('feed_icon_id')->whereNotNull('last_succeeded_at')->lazyById(200) as $feed) {
            $this->link($feed);
        }

        FeedIcon::query()->whereDoesntHave('feeds')->whereNotIn('url', $curated)->delete();

        foreach (FeedIcon::query()->due()->select(FeedIcon::LISTED)->lazyById(200) as $icon) {
            FetchFeedIconJob::dispatch($icon);
        }
    }

    /**
     * Connect a feed to the icon it uses now. Feeds of the same website share one.
     */
    public function link(Feed $feed): void
    {
        $url = $feed->iconSource();

        if (strlen($url) > FeedIcon::MAX_URL_LENGTH) {
            $feed->icon()->dissociate()->save();

            return;
        }

        $icon = FeedIcon::query()->select(FeedIcon::LISTED)->firstOrCreate(['url' => $url]);
        $feed->icon()->associate($icon)->save();

        if ($icon->checked_at === null) {
            FetchFeedIconJob::dispatch($icon)->afterCommit();
        }
    }
}
