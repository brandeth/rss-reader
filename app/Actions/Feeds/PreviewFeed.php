<?php

namespace App\Actions\Feeds;

use App\Enums\FeedStatus;
use App\Exceptions\FeedException;
use App\Models\Feed;
use Illuminate\Support\Facades\Cache;

/**
 * @phpstan-import-type Headline from ListHeadlines
 */
class PreviewFeed
{
    private const SIZE = 5;

    private const FRESH_HOURS = 24;

    private const CACHE_MINUTES = 30;

    public function __construct(private FindFeed $findFeed, private ListHeadlines $headlines) {}

    /**
     * Get the latest headlines of a curated feed, so that a user can decide whether to follow it.
     *
     * Feeds that are not kept up to date for anyone are read from their website, and the result is kept for a while.
     *
     * @return list<Headline>
     *
     * @throws FeedException
     */
    public function handle(string $url): array
    {
        return $this->stored($url) ?? Cache::remember(
            'feed-preview.'.hash('sha256', $url),
            now()->addMinutes(self::CACHE_MINUTES),
            fn (): array => $this->read($url),
        );
    }

    /**
     * @return list<Headline>|null
     */
    private function stored(string $url): ?array
    {
        $feed = Feed::query()
            ->where(fn ($query) => $query->where('starter_url', $url)->orWhere('url', $url))
            ->where('status', FeedStatus::Active)
            ->where('last_succeeded_at', '>=', now()->subHours(self::FRESH_HOURS))
            ->first();

        if ($feed === null) {
            return null;
        }

        return $this->headlines->stored($feed, self::SIZE);
    }

    /**
     * @return list<Headline>
     *
     * @throws FeedException
     */
    private function read(string $url): array
    {
        return $this->headlines->parsed($this->findFeed->handle($url)->parsed, self::SIZE);
    }
}
