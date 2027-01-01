<?php

namespace App\Actions\Feeds;

use App\Exceptions\FeedException;
use App\Models\Feed;
use App\Models\FeedIcon;
use App\Models\User;

class LookUpFeed
{
    public function __construct(private FindFeed $findFeed, private NormalizeFeedUrl $normalizeUrl) {}

    /**
     * Describe the feed of a website, so that a user can decide whether to follow it. Nothing is saved.
     *
     * @return array{url: string, siteUrl: string, title: string, description: string, iconUrl: string|null, subscriptionId: int|null}
     *
     * @throws FeedException
     */
    public function handle(User $user, string $url): array
    {
        $url = $this->normalizeUrl->handle($url);
        $feed = Feed::where('url', $url)->whereNotNull('last_succeeded_at')->first() ?? $this->read($url);
        $siteUrl = $feed->site_url ?? $feed->url;

        return [
            'url' => $feed->url,
            'siteUrl' => $siteUrl,
            'title' => $feed->title ?? (parse_url($siteUrl, PHP_URL_HOST) ?: $siteUrl),
            'description' => $feed->description ?? '',
            'iconUrl' => FeedIcon::query()->where('url', $feed->iconSource())->first(FeedIcon::LISTED)?->copyUrl(),
            'subscriptionId' => $user->subscriptions()->whereRelation('feed', 'url', $feed->url)->value('id'),
        ];
    }

    /**
     * @throws FeedException
     */
    private function read(string $url): Feed
    {
        $found = $this->findFeed->handle($url);

        return new Feed([
            'url' => $found->url,
            'title' => $found->parsed->title,
            'description' => $found->parsed->description,
            'site_url' => $found->parsed->siteUrl,
            'icon_url' => $found->parsed->iconUrl,
        ]);
    }
}
