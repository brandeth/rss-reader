<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\BuildDigest;
use App\Actions\Feeds\ItemSearch;
use App\Actions\Feeds\PrepareArticle;
use App\Enums\DigestPeriod;
use App\Enums\SavedSort;
use App\Models\Category;
use App\Models\FeedItem;
use App\Models\ItemRead;
use App\Models\Subscription;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ReaderController extends Controller
{
    /**
     * Show an article, with links to the articles around it in the list it was opened from.
     */
    public function show(Request $request, FeedItem $item, PrepareArticle $prepareArticle, BuildDigest $buildDigest): Response
    {
        Gate::authorize('view', $item);

        $user = $request->user();
        $type = $request->string('list')->toString();
        $id = $request->integer('id');
        $isUnreadOnly = $request->query('filter') === 'unread';
        $period = $type === 'digest' ? DigestPeriod::tryFrom($request->string('period')->toString()) ?? DigestPeriod::Day : null;

        $itemSearch = $type === 'search' ? ItemSearch::fromRequest($request, $user) : null;
        $subscriptions = $itemSearch?->subscriptions() ?? $user->subscriptions()->inList($type, $id);

        // A list that does not exist or no longer has this item falls back to all items.
        if ($itemSearch?->text === '' || ! $subscriptions->where('feed_id', $item->feed_id)->exists()) {
            [$type, $id, $itemSearch] = ['all', 0, null];
        }

        $savedAt = $user->savedItems()->where('feed_item_id', $item->id)->value('saved_at');

        if ($type === 'saved' && $savedAt === null) {
            $type = 'all';
        }

        $sort = $type === 'saved' ? SavedSort::tryFrom($request->string('sort')->toString()) ?? SavedSort::Saved : SavedSort::Published;
        $search = $request->string('search')->trim()->toString();
        $position = $sort === SavedSort::Saved ? $savedAt : $item->sort_at;

        $subscription = $user->subscriptions()->with(['feed', 'category'])->where('feed_id', $item->feed_id)->sole();
        $items = $itemSearch?->items() ?? FeedItem::query()
            ->whereIn('feed_id', $user->subscriptions()->inList($type, $id)->select('feed_id'))
            ->when($type === 'saved', fn (Builder $query) => $query->savedBy($user)->matching($search));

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
            'isSaved' => $savedAt !== null,
            'list' => fn (): array => match (true) {
                $period !== null => $this->describeDigest($period),
                $itemSearch !== null => $this->describeSearch($itemSearch),
                $type === 'saved' => $this->describeSaved($sort, $search),
                default => $this->describeList($type, $id, $subscription, $isUnreadOnly),
            },
            // Opening an article marks it as read, so the previous article is offered even in the unread list.
            'previous' => fn (): ?array => $period === null
                ? $this->neighbour($items->clone(), $item, '>', $sort, $position)
                : $this->digestNeighbour($buildDigest->handle($user, $period), $item, -1),
            'next' => fn (): ?array => $period === null
                ? $this->neighbour($items->clone()->when($isUnreadOnly, fn (Builder $query) => $query->unreadBy($user)), $item, '<', $sort, $position)
                : $this->digestNeighbour($buildDigest->handle($user, $period), $item, 1),
        ]);
    }

    /**
     * Get the closest newer (">") or older ("<") item.
     *
     * @param  Builder<FeedItem>  $query
     * @param  '<'|'>'  $operator
     * @param  CarbonInterface  $position  The date of the item in the column that the list is ordered by.
     * @return array{id: int, title: string}|null
     */
    private function neighbour(Builder $query, FeedItem $item, string $operator, SavedSort $sort, CarbonInterface $position): ?array
    {
        $direction = $operator === '<' ? 'desc' : 'asc';

        $neighbour = $query
            ->where(fn (Builder $query) => $query
                ->where($sort->column(), $operator, $position)
                ->orWhere(fn (Builder $query) => $query->where($sort->column(), $position)->where('feed_items.id', $operator, $item->id)))
            ->orderBy($sort->column(), $direction)
            ->orderBy('feed_items.id', $direction)
            ->first(['feed_items.id', 'title']);

        return $neighbour === null ? null : ['id' => $neighbour->id, 'title' => $neighbour->title];
    }

    /**
     * Get the item before (-1) or after (1) an item in the digest, which is not ordered by date.
     *
     * @param  Collection<int, array{category: Category|null, total: int, items: Collection<int, FeedItem>}>  $sections
     * @return array{id: int, title: string}|null
     */
    private function digestNeighbour(Collection $sections, FeedItem $item, int $offset): ?array
    {
        $items = $sections->flatMap(fn (array $section): Collection => $section['items'])->values();
        $index = $items->search(fn (FeedItem $other): bool => $other->id === $item->id);
        $neighbour = $index === false ? null : $items->get($index + $offset);

        return $neighbour === null ? null : ['id' => $neighbour->id, 'title' => $neighbour->title];
    }

    /**
     * @return array{type: string, id: null, filter: string, period: string, title: string, url: string}
     */
    private function describeDigest(DigestPeriod $period): array
    {
        return [
            'type' => 'digest',
            'id' => null,
            'filter' => 'all',
            'period' => $period->value,
            'title' => 'Digest',
            'url' => route('digest', $period === DigestPeriod::Day ? [] : ['period' => $period->value], absolute: false),
        ];
    }

    /**
     * @return array{type: string, id: null, filter: string, sort: string, search: string, title: string, url: string}
     */
    private function describeSaved(SavedSort $sort, string $search): array
    {
        // The browser recognizes the list by its address, where parameters are in alphabetical order.
        $query = array_filter([
            'search' => $search,
            'sort' => $sort === SavedSort::Saved ? '' : $sort->value,
        ], fn (string $value): bool => $value !== '');

        return [
            'type' => 'saved',
            'id' => null,
            'filter' => 'all',
            'sort' => $sort->value,
            'search' => $search,
            'title' => 'Saved',
            'url' => route('saved', $query, absolute: false),
        ];
    }

    /**
     * @return array{type: string, id: int|null, in: string, filter: string, period: string|null, search: string, title: string, url: string}
     */
    private function describeSearch(ItemSearch $search): array
    {
        return [
            'type' => 'search',
            'id' => $search->id,
            'in' => $search->type,
            'filter' => 'all',
            'period' => $search->period?->value,
            'search' => $search->text,
            'title' => 'Search',
            'url' => route('search', $search->toQuery(), absolute: false),
        ];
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
