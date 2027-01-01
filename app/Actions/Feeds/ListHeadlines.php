<?php

namespace App\Actions\Feeds;

use App\Models\Feed;
use App\Models\FeedItem;

/**
 * Lists the latest headlines of a feed, for someone who decides whether to follow it.
 *
 * Articles without a date come last, because nothing shows that they are new.
 *
 * @phpstan-type Headline array{title: string, url: string|null, date: string|null}
 */
class ListHeadlines
{
    /**
     * @return list<Headline>
     */
    public function stored(Feed $feed, int $limit): array
    {
        return array_values($feed->items()
            ->select(['id', 'title', 'url', 'published_at'])
            ->orderByRaw('published_at is null')
            ->orderByDesc('sort_at')
            ->orderByDesc('id')
            ->limit($limit)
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
     */
    public function parsed(ParsedFeed $feed, int $limit): array
    {
        return array_values(collect($feed->items)
            ->sortByDesc(fn (ParsedItem $item): int => $item->publishedAt?->getTimestamp() ?? PHP_INT_MIN)
            ->take($limit)
            ->map(fn (ParsedItem $item): array => [
                'title' => $item->title,
                'url' => $item->url,
                'date' => $item->publishedAt?->toIso8601ZuluString(),
            ])
            ->all());
    }
}
