<?php

namespace App\Actions\Feeds;

use App\Enums\FeedError;
use App\Enums\FeedStatus;
use App\Exceptions\FeedException;
use App\Models\Feed;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class RefreshFeed
{
    private const MAX_ITEMS = 200;

    private const FIRST_RETRY_MINUTES = 15;

    private const MAX_WAIT_MINUTES = 24 * 60;

    private const FAILURES_BEFORE_DEAD = 10;

    private const DEAD_RETRY_DAYS = 7;

    public function __construct(private DownloadFeed $download, private ParseFeed $parse, private QueueFeedIcons $icons) {}

    /**
     * Fetch a feed, store its items and record when it may be fetched again.
     *
     * Problems with the feed itself are recorded on the feed instead of being thrown.
     */
    public function handle(Feed $feed): void
    {
        // Scheduling a retry up front keeps a feed that crashes the worker from being picked up again at once.
        $feed->update([
            'last_attempted_at' => now(),
            'next_fetch_at' => now()->addMinutes(self::FIRST_RETRY_MINUTES),
        ]);

        try {
            $download = $this->download->handle($feed->url, $feed->etag, $feed->last_modified);
            $parsed = $download->body === null
                ? null
                : $this->parse->handle($download->body, $download->contentType, $download->url);
        } catch (FeedException $exception) {
            $this->recordFailure($feed, $exception);

            return;
        }

        $this->store($feed, $download, $parsed);
    }

    /**
     * Store a download that succeeded. Without a parsed feed, the feed has not changed.
     */
    public function store(Feed $feed, DownloadedFeed $download, ?ParsedFeed $parsed): void
    {
        DB::transaction(function () use ($feed, $download, $parsed): void {
            if ($parsed !== null) {
                $this->storeItems($feed, $parsed->items);
            }

            $this->recordSuccess($feed, $download, $parsed);
        });
    }

    private function recordSuccess(Feed $feed, DownloadedFeed $download, ?ParsedFeed $parsed): void
    {
        if ($parsed !== null) {
            $feed->fill([
                'title' => $parsed->title ?? $feed->title,
                'description' => $parsed->description ?? $feed->description,
                'site_url' => $parsed->siteUrl ?? $feed->site_url,
                'icon_url' => $parsed->iconUrl ?? $feed->icon_url,
                'etag' => $download->etag,
                'last_modified' => $download->lastModified,
            ]);
        }

        if ($download->movedTo !== null && $this->canMoveTo($download->movedTo)) {
            $feed->url = $download->movedTo;
        }

        $feed->fill([
            'status' => FeedStatus::Active,
            'last_error' => null,
            'failure_count' => 0,
            'last_attempted_at' => now(),
            'last_succeeded_at' => now(),
            'next_fetch_at' => now()->addSeconds(min($download->maxAge ?? 0, self::MAX_WAIT_MINUTES * 60)),
        ])->save();

        $this->icons->link($feed);
    }

    /**
     * Wait twice as long after each failure. Feeds that are considered dead are still checked now and then.
     */
    private function recordFailure(Feed $feed, FeedException $exception): void
    {
        $failures = $feed->failure_count + 1;
        $isDead = $exception->error === FeedError::Gone || $failures >= self::FAILURES_BEFORE_DEAD;
        $wait = min(self::FIRST_RETRY_MINUTES * 2 ** min($failures - 1, 10), self::MAX_WAIT_MINUTES);
        $requestedWait = min(intdiv($exception->retryAfter ?? 0, 60) + 1, self::MAX_WAIT_MINUTES);

        $feed->update([
            'status' => $isDead ? FeedStatus::Dead : FeedStatus::Error,
            'last_error' => $exception->error,
            'failure_count' => $failures,
            'next_fetch_at' => $isDead
                ? now()->addDays(self::DEAD_RETRY_DAYS)
                : now()->addMinutes(max($wait, $requestedWait)),
        ]);
    }

    /**
     * Two feeds can move to the same address, but only one of them can own it.
     */
    private function canMoveTo(string $url): bool
    {
        return strlen($url) <= Feed::MAX_URL_LENGTH && Feed::where('url', $url)->doesntExist();
    }

    /**
     * Add new items and update the ones that are already stored, keeping their place in the list.
     *
     * @param  list<ParsedItem>  $items
     */
    private function storeItems(Feed $feed, array $items): void
    {
        $now = CarbonImmutable::now();

        $rows = collect($items)
            ->sortByDesc(fn (ParsedItem $item): CarbonImmutable => $item->publishedAt ?? $now)
            ->take(self::MAX_ITEMS)
            ->values()
            ->map(fn (ParsedItem $item, int $position): array => [
                'guid_hash' => hash('sha256', $item->guid),
                'url' => $item->url,
                'title' => $item->title,
                'author' => $item->author,
                'summary' => $item->summary,
                'content' => $item->content,
                'image_url' => $item->imageUrl,
                'published_at' => $item->publishedAt,
                'sort_at' => $item->publishedAt === null
                    ? $now->subSeconds($position)
                    : $item->publishedAt->min($now),
            ]);

        foreach ($rows->chunk(50) as $chunk) {
            $feed->items()->upsert(
                $chunk->all(),
                ['feed_id', 'guid_hash'],
                ['url', 'title', 'author', 'summary', 'content', 'image_url'],
            );
        }
    }
}
