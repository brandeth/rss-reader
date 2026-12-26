<?php

namespace App\Actions\Feeds;

use App\Models\Category;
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
        $subscriptions = $user->subscriptions()->with('feed')->withStats($user)->get()
            ->sortBy(fn (Subscription $subscription): string => $subscription->title(), SORT_NATURAL | SORT_FLAG_CASE);

        $byCategory = $subscriptions->groupBy(fn (Subscription $subscription): int => $subscription->category_id ?? 0);

        return [
            'unreadCount' => (int) $subscriptions->sum('unread_count'),
            'savedCount' => $user->savedItems()->count(),
            'problemCount' => $subscriptions
                ->filter(fn (Subscription $subscription): bool => $subscription->health()->isProblem())
                ->count(),
            'categories' => array_values($user->categories()->orderBy('position')->orderBy('id')->get()
                ->map(fn (Category $category): array => [
                    'id' => $category->id,
                    'name' => $category->name,
                    ...$this->group($byCategory->get($category->id, collect())),
                ])
                ->all()),
            'uncategorized' => $this->group($byCategory->get(0, collect())),
        ];
    }

    /**
     * @param  Collection<int, Subscription>  $subscriptions
     * @return array{unreadCount: int, feeds: list<array<string, mixed>>}
     */
    private function group(Collection $subscriptions): array
    {
        return [
            'unreadCount' => (int) $subscriptions->sum('unread_count'),
            'feeds' => array_values($subscriptions
                ->map(fn (Subscription $subscription): array => [
                    'id' => $subscription->id,
                    'title' => $subscription->title(),
                    'iconUrl' => $subscription->feed->iconUrl(),
                    'health' => $subscription->health()->value,
                    'unreadCount' => (int) $subscription->unread_count,
                ])
                ->all()),
        ];
    }
}
