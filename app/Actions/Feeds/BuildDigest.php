<?php

namespace App\Actions\Feeds;

use App\Enums\DigestPeriod;
use App\Models\Category;
use App\Models\FeedItem;
use App\Models\User;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Picks a few recent items from each category, sharing the places between feeds so that busy ones do not hide the others.
 */
class BuildDigest
{
    private const MAX_PER_FEED = 2;

    private const MIN_PER_SECTION = 5;

    /** Readers with few categories get more items in each. */
    private const TARGET_SIZE = 15;

    private const RARE_AFTER_DAYS = 14;

    /**
     * Get the sections of the digest in the order of the user's categories.
     *
     * Items that were already read are included, so that the digest does not refill while someone works through it.
     *
     * @return Collection<int, array{category: Category|null, total: int, items: Collection<int, FeedItem>}>
     */
    public function handle(User $user, DigestPeriod $period): Collection
    {
        $start = $period->start();
        $subscriptions = $user->subscriptions()->with(['feed', 'category'])->get()->keyBy('feed_id');
        $candidates = $this->candidates($subscriptions->keys(), $start);

        $sections = $candidates
            ->groupBy(fn (object $row): int => (int) $subscriptions[$row->feed_id]->category_id)
            ->sortBy(fn (Collection $rows, int $categoryId): array => $this->order($subscriptions[$rows[0]->feed_id]->category));

        $size = max(self::MIN_PER_SECTION, intdiv(self::TARGET_SIZE, max(1, $sections->count())));
        $picks = $sections->map(fn (Collection $rows): Collection => $rows
            ->sortBy([['position', 'asc'], ['feed_total', 'asc'], ['sort_at', 'desc'], ['id', 'desc']])
            ->take($size));

        $items = $this->items($user, $picks->flatten(1)->pluck('id'));
        $previousDates = $this->previousDates($picks->flatten(1)->pluck('feed_id')->unique(), $start);

        return $sections->map(fn (Collection $rows, int $categoryId): array => [
            'category' => $subscriptions[$rows[0]->feed_id]->category,
            'total' => (int) $rows->unique('feed_id')->sum('feed_total'),
            'items' => $picks[$categoryId]
                ->filter(fn (object $row): bool => $items->has($row->id))
                ->map(fn (object $row): FeedItem => $items[$row->id]
                    ->setRelation('subscription', $subscriptions[$row->feed_id])
                    ->setAttribute('reason', $this->reason($row, $items[$row->id], $previousDates->get($row->feed_id), $period)))
                ->values(),
        ])->values();
    }

    /**
     * Get the newest items of each feed, with their position in it and how many it published.
     *
     * @param  Collection<int, int>  $feedIds
     * @return Collection<int, object{id: int, feed_id: int, sort_at: string, position: int, feed_total: int}>
     */
    private function candidates(Collection $feedIds, CarbonImmutable $start): Collection
    {
        $ranked = FeedItem::query()
            ->select(['id', 'feed_id', 'sort_at'])
            ->selectRaw('row_number() over (partition by feed_id order by sort_at desc, id desc) as position')
            ->selectRaw('count(*) over (partition by feed_id) as feed_total')
            ->whereIn('feed_id', $feedIds)
            ->where('sort_at', '>=', $start);

        /** @var Collection<int, object{id: int, feed_id: int, sort_at: string, position: int, feed_total: int}> */
        return DB::query()->fromSub($ranked, 'ranked')->where('position', '<=', self::MAX_PER_FEED)->get();
    }

    /**
     * @param  Collection<int, int>  $ids
     * @return Collection<int, FeedItem>
     */
    private function items(User $user, Collection $ids): Collection
    {
        return FeedItem::query()
            ->select(['id', 'feed_id', 'url', 'title', 'summary', 'image_url', 'published_at', 'sort_at'])
            ->selectRaw('content is not null as has_content')
            ->withExists(['reads as is_read' => fn (Builder $query) => $query->where('user_id', $user->id)])
            ->whereKey($ids)
            ->get()
            ->keyBy('id');
    }

    /**
     * Get when each feed last published before the digest starts.
     *
     * @param  Collection<int, int>  $feedIds
     * @return Collection<int, string>
     */
    private function previousDates(Collection $feedIds, CarbonImmutable $start): Collection
    {
        return FeedItem::query()
            ->toBase()
            ->selectRaw('feed_id, max(sort_at) as previous_at')
            ->whereIn('feed_id', $feedIds)
            ->where('sort_at', '<', $start)
            ->groupBy('feed_id')
            ->pluck('previous_at', 'feed_id');
    }

    /**
     * Explain why an item was picked.
     *
     * @param  object{id: int, feed_id: int, sort_at: string, position: int, feed_total: int}  $row
     */
    private function reason(object $row, FeedItem $item, ?string $previousDate, DigestPeriod $period): string
    {
        $previous = $previousDate === null ? null : CarbonImmutable::parse($previousDate);
        $isFirstInPeriod = (int) $row->position === (int) $row->feed_total;

        if ($isFirstInPeriod && $previous !== null && $previous->diffInDays($item->sort_at) >= self::RARE_AFTER_DAYS) {
            return __('First post in :time', ['time' => $item->sort_at->diffForHumans($previous, CarbonInterface::DIFF_ABSOLUTE)]);
        }

        return match (true) {
            (int) $row->feed_total === 1 && $period === DigestPeriod::Day => __('Only post today'),
            (int) $row->feed_total === 1 => __('Only post this week'),
            $period === DigestPeriod::Day => __(':count posts today', ['count' => $row->feed_total]),
            default => __(':count posts this week', ['count' => $row->feed_total]),
        };
    }

    /**
     * @return array{int, int}
     */
    private function order(?Category $category): array
    {
        return $category === null ? [PHP_INT_MAX, 0] : [$category->position, $category->id];
    }
}
