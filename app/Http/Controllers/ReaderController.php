<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\PrepareArticle;
use App\Models\FeedItem;
use App\Models\ItemRead;
use App\Models\Subscription;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ReaderController extends Controller
{
    /**
     * Show an article, with links to the articles around it in the list it was opened from.
     */
    public function show(Request $request, FeedItem $item, PrepareArticle $prepareArticle): Response
    {
        Gate::authorize('view', $item);

        $user = $request->user();
        $type = $request->string('list')->toString();
        $id = $request->integer('id');
        $isUnreadOnly = $request->query('filter') === 'unread';

        // A list that does not exist or no longer has this item falls back to all items.
        if (! $user->subscriptions()->inList($type, $id)->where('feed_id', $item->feed_id)->exists()) {
            [$type, $id] = ['all', 0];
        }

        $subscription = $user->subscriptions()->with(['feed', 'category'])->where('feed_id', $item->feed_id)->sole();
        $items = FeedItem::query()->whereIn('feed_id', $user->subscriptions()->inList($type, $id)->select('feed_id'));

        return Inertia::render('reader', [
            'article' => fn (): array => [
                'id' => $item->id,
                'url' => $item->url,
                'title' => $item->title,
                'author' => $item->author,
                'summary' => $item->summary,
                'content' => $prepareArticle->handle($item),
                'date' => $item->sort_at->toIso8601ZuluString(),
                'hasDate' => $item->published_at !== null,
                'source' => [
                    'id' => $subscription->id,
                    'title' => $subscription->title(),
                    'iconUrl' => $subscription->feed->iconUrl(),
                ],
            ],
            'isRead' => fn (): bool => ItemRead::query()->where('user_id', $user->id)->where('feed_item_id', $item->id)->exists(),
            'list' => fn (): array => $this->describeList($type, $id, $subscription, $isUnreadOnly),
            // Opening an article marks it as read, so the previous article is offered even in the unread list.
            'previous' => fn (): ?array => $this->neighbour($items->clone(), $item, '>'),
            'next' => fn (): ?array => $this->neighbour(
                $items->clone()->when($isUnreadOnly, fn (Builder $query) => $query->unreadBy($user)),
                $item,
                '<',
            ),
        ]);
    }

    /**
     * Get the closest newer (">") or older ("<") item.
     *
     * @param  Builder<FeedItem>  $query
     * @param  '<'|'>'  $operator
     * @return array{id: int, title: string}|null
     */
    private function neighbour(Builder $query, FeedItem $item, string $operator): ?array
    {
        $direction = $operator === '<' ? 'desc' : 'asc';

        $neighbour = $query
            ->where(fn (Builder $query) => $query
                ->where('sort_at', $operator, $item->sort_at)
                ->orWhere(fn (Builder $query) => $query->where('sort_at', $item->sort_at)->where('id', $operator, $item->id)))
            ->orderBy('sort_at', $direction)
            ->orderBy('id', $direction)
            ->first(['id', 'title']);

        return $neighbour === null ? null : ['id' => $neighbour->id, 'title' => $neighbour->title];
    }

    /**
     * @return array{type: string, id: int|null, filter: string, title: string, url: string}
     */
    private function describeList(string $type, int $id, Subscription $subscription, bool $isUnreadOnly): array
    {
        [$title, $url] = match ($type) {
            'category' => [(string) $subscription->category?->name, route('categories.show', $id, absolute: false)],
            'uncategorized' => ['Uncategorized', route('categories.uncategorized', absolute: false)],
            'feed' => [$subscription->title(), route('subscriptions.show', $id, absolute: false)],
            default => ['All Items', route('dashboard', absolute: false)],
        };

        return [
            'type' => $type,
            'id' => $id ?: null,
            'filter' => $isUnreadOnly ? 'unread' : 'all',
            'title' => $title,
            'url' => $isUnreadOnly ? $url.'?filter=unread' : $url,
        ];
    }
}
