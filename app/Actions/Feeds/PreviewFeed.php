<?php

namespace App\Actions\Feeds;

use App\Enums\FeedStatus;
use App\Exceptions\FeedException;
use App\Models\Feed;
use App\Models\FeedItem;
use Illuminate\Support\Facades\Cache;

/**
 * @phpstan-type Headline array{title: string, url: string|null, date: string|null}
 */
class PreviewFeed
{
    private const SIZE = 5;

    private const FRESH_HOURS = 24;

    private const CACHE_MINUTES = 30;

    public function __construct(private FindFeed $findFeed) {}

    /**
     * Get the latest headlines of a curated feed, so that a user can decide whether to follow it.
     *
     * Articles without a date come last, because nothing shows that they are new. Feeds that are not kept up to date for anyone are read from their website, and the result is kept for a while.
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

        return array_values($feed->items()
            ->select(['id', 'title', 'url', 'published_at'])
            ->orderByRaw('published_at is null')
            ->orderByDesc('sort_at')
            ->orderByDesc('id')
            ->limit(self::SIZE)
            ->get()
            ->map(fn (FeedItem $item): array => [
                'title' => $item->title,
                'url' => $item->url,
                'date' => $item->published_at?->toIso8601ZuluString(),
            ])
            ->all());
    }

    /**
     * @return list<Headline>
     *
     * @throws FeedException
     */
    private function read(string $url): array
    {
        return array_values(collect($this->findFeed->handle($url)->parsed->items)
            ->sortByDesc(fn (ParsedItem $item): int => $item->publishedAt?->getTimestamp() ?? PHP_INT_MIN)
            ->take(self::SIZE)
            ->map(fn (ParsedItem $item): array => [
                'title' => $item->title,
                'url' => $item->url,
                'date' => $item->publishedAt?->toIso8601ZuluString(),
            ])
            ->all());
    }
}
