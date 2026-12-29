<?php

namespace App\Actions\Feeds;

use App\Exceptions\FeedException;
use App\Models\Feed;
use App\Models\Subscription;
use App\Models\User;

class SubscribeToFeed
{
    public function __construct(
        private FindFeed $findFeed,
        private RefreshFeed $refresh,
        private NormalizeFeedUrl $normalizeUrl,
    ) {}

    /**
     * Subscribe a user to the feed at a URL, or to the feed that the web page at that URL links to.
     *
     * The feed is read before anything is saved. An existing subscription is returned as it is.
     *
     * @throws FeedException
     */
    public function handle(User $user, string $url, ?int $categoryId = null): Subscription
    {
        $url = $this->normalizeUrl->handle($url);
        $feed = Feed::where('url', $url)->whereNotNull('last_succeeded_at')->first() ?? $this->read($url);

        return $user->subscriptions()->firstOrCreate(['feed_id' => $feed->id], ['category_id' => $categoryId]);
    }

    /**
     * @throws FeedException
     */
    private function read(string $url): Feed
    {
        $found = $this->findFeed->handle($url);
        $feed = Feed::firstOrCreate(['url' => $found->url]);
        $this->refresh->store($feed, $found->download, $found->parsed);

        return $feed;
    }
}
