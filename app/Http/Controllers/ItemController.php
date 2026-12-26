<?php

namespace App\Http\Controllers;

use App\Enums\FeedStatus;
use App\Http\Resources\FeedItemResource;
use App\Http\Resources\SubscriptionResource;
use App\Models\Category;
use App\Models\FeedItem;
use App\Models\Subscription;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ItemController extends Controller
{
    private const PER_PAGE = 30;

    /**
     * Show the items of every feed the user follows. New users choose their first feeds before that.
     */
    public function index(Request $request): Response|RedirectResponse
    {
        if ($request->user()->onboarded_at === null && $request->user()->subscriptions()->doesntExist()) {
            return to_route('onboarding.show');
        }

        return $this->list($request, 'all', 'All Items', $request->user()->subscriptions()->getQuery());
    }

    /**
     * Show the items of the feeds in a category.
     */
    public function category(Request $request, Category $category): Response
    {
        Gate::authorize('view', $category);

        return $this->list($request, 'category', $category->name, $category->subscriptions()->getQuery(), $category->id);
    }

    /**
     * Show the items of the feeds that are not in a category.
     */
    public function uncategorized(Request $request): Response
    {
        return $this->list(
            $request,
            'uncategorized',
            'Uncategorized',
            $request->user()->subscriptions()->whereNull('category_id')->getQuery(),
        );
    }

    /**
     * Show the items of one feed.
     */
    public function subscription(Request $request, Subscription $subscription): Response
    {
        Gate::authorize('view', $subscription);

        return $this->list(
            $request,
            'feed',
            $subscription->title(),
            Subscription::query()->whereKey($subscription->id),
            $subscription->id,
        )->with('feed', fn () => SubscriptionResource::make(
            Subscription::query()->with('feed')->withStats($request->user())->findOrFail($subscription->id),
        ));
    }

    /**
     * @param  'all'|'category'|'uncategorized'|'feed'  $type
     * @param  Builder<Subscription>  $query
     */
    private function list(Request $request, string $type, string $title, Builder $query, ?int $id = null): Response
    {
        $user = $request->user();
        $filter = $request->query('filter') === 'unread' ? 'unread' : 'all';
        $subscriptions = $query->with(['feed', 'category'])->get()->keyBy('feed_id');

        $items = FeedItem::query()->whereIn('feed_id', $subscriptions->keys());

        return Inertia::render('items', [
            'title' => $title,
            'scope' => ['type' => $type, 'id' => $id],
            'filter' => $filter,
            'followsFeeds' => $subscriptions->isNotEmpty(),
            'isFetching' => $subscriptions->contains(
                fn (Subscription $subscription): bool => $subscription->feed->status === FeedStatus::Pending,
            ),
            'latestItemId' => fn () => (int) $items->clone()->max('id'),
            'newItemCount' => Inertia::optional(fn () => $items->clone()->where('id', '>', $request->integer('after'))->count()),
            'unreadCount' => fn () => $items->clone()->unreadBy($user)->count(),
            'items' => Inertia::scroll(fn () => FeedItemResource::collection($items->clone()
                ->select(['id', 'feed_id', 'url', 'title', 'summary', 'image_url', 'published_at', 'sort_at'])
                ->selectRaw('content is not null as has_content')
                ->withExists(['reads as is_read' => fn (Builder $query) => $query->where('user_id', $user->id)])
                ->when($filter === 'unread', fn (Builder $query) => $query->unreadBy($user))
                ->orderByDesc('sort_at')
                ->orderByDesc('id')
                ->cursorPaginate(self::PER_PAGE)
                ->through(fn (FeedItem $item): FeedItem => $item->setRelation('subscription', $subscriptions[$item->feed_id])))),
        ]);
    }
}
