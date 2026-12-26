<?php

namespace App\Http\Controllers;

use App\Enums\SavedSort;
use App\Http\Resources\FeedItemResource;
use App\Models\FeedItem;
use App\Models\SavedItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class SavedItemController extends Controller
{
    private const PER_PAGE = 30;

    /**
     * Show the items the user saved for later.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $sort = SavedSort::tryFrom($request->string('sort')->toString()) ?? SavedSort::Saved;
        $search = $request->string('search')->trim()->toString();
        $subscriptions = $user->subscriptions()->with(['feed', 'category'])->get()->keyBy('feed_id');

        $items = FeedItem::query()
            ->whereIn('feed_id', $subscriptions->keys())
            ->savedBy($user)
            ->matching($search);

        return Inertia::render('saved', [
            'sort' => $sort->value,
            'search' => $search,
            'total' => fn (): int => $items->clone()->count(),
            'items' => Inertia::scroll(fn () => FeedItemResource::collection($items->clone()
                ->forList($user)
                ->addSelect('saved_items.saved_at')
                ->withCasts(['saved_at' => 'datetime'])
                ->orderByDesc($sort->column())
                ->orderByDesc('feed_items.id')
                ->cursorPaginate(self::PER_PAGE)
                ->through(fn (FeedItem $item): FeedItem => $item->setRelation('subscription', $subscriptions[$item->feed_id])))),
        ]);
    }

    /**
     * Save an item for later. An item that is already saved keeps its place in the list.
     */
    public function store(Request $request, FeedItem $item): RedirectResponse
    {
        Gate::authorize('view', $item);

        SavedItem::query()->insertOrIgnore([
            'user_id' => $request->user()->id,
            'feed_item_id' => $item->id,
            'saved_at' => now(),
        ]);

        return back();
    }

    /**
     * Remove an item from the saved items.
     */
    public function destroy(Request $request, FeedItem $item): RedirectResponse
    {
        Gate::authorize('view', $item);

        $item->saves()->where('user_id', $request->user()->id)->delete();

        return back();
    }
}
