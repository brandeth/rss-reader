<?php

namespace App\Actions\Feeds;

use App\Models\Category;
use App\Models\FeedItem;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Collection;

class BuildSidebar
{
    /**
     * List the user's categories and feeds with their unread counts, and count the saved items.
     *
     * @return array{
     *     unreadCount: int,
     *     savedCount: int,
     *     problemCount: int,
     *     categories: list<array{id: int, name: string, unreadCount: int, feeds: list<array<string, mixed>>}>,
     *     uncategorized: array{unreadCount: int, feeds: list<array<string, mixed>>},
     * }
     */
    public function handle(User $user): array
    {
        $subscriptions = $user->subscriptions()->with('feed')->withLatestItemDate()->get()
            ->sortBy(fn (Subscription $subscription): string => $subscription->title(), SORT_NATURAL | SORT_FLAG_CASE);

        $unreadCounts = $this->unreadCounts($user);
        $byCategory = $subscriptions->groupBy(fn (Subscription $subscription): int => $subscription->category_id ?? 0);

        return [
            'unreadCount' => $unreadCounts->sum(),
            'savedCount' => $user->savedItems()->count(),
            'problemCount' => $subscriptions
                ->filter(fn (Subscription $subscription): bool => $subscription->health()->isProblem())
                ->count(),
            'categories' => array_values($user->categories()->orderBy('position')->orderBy('id')->get()
                ->map(fn (Category $category): array => [
                    'id' => $category->id,
                    'name' => $category->name,
                    ...$this->group($byCategory->get($category->id, collect()), $unreadCounts),
                ])
                ->all()),
            'uncategorized' => $this->group($byCategory->get(0, collect()), $unreadCounts),
        ];
    }

    /**
     * Count the unread items of each feed. Counting them all at once is much faster than feed by feed.
     *
     * @return Collection<int, int> The counts by feed. Feeds without unread items are left out.
     */
    private function unreadCounts(User $user): Collection
    {
        return FeedItem::query()
            ->whereIn('feed_id', $user->subscriptions()->select('feed_id'))
            ->unreadBy($user)
            ->groupBy('feed_id')
            ->selectRaw('feed_id, count(*) as unread_count')
            ->toBase()
            ->pluck('unread_count', 'feed_id')
            ->map(fn (int|string $count): int => (int) $count);
    }

    /**
     * @param  Collection<int, Subscription>  $subscriptions
     * @param  Collection<int, int>  $unreadCounts
     * @return array{unreadCount: int, feeds: list<array<string, mixed>>}
     */
    private function group(Collection $subscriptions, Collection $unreadCounts): array
    {
        return [
            'unreadCount' => (int) $subscriptions->sum(fn (Subscription $subscription): int => $unreadCounts->get($subscription->feed_id, 0)),
            'feeds' => array_values($subscriptions
                ->map(fn (Subscription $subscription): array => [
                    'id' => $subscription->id,
                    'title' => $subscription->title(),
                    'iconUrl' => $subscription->feed->iconUrl(),
                    'health' => $subscription->health()->value,
                    'unreadCount' => $unreadCounts->get($subscription->feed_id, 0),
                ])
                ->all()),
        ];
    }
}
