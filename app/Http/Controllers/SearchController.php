<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\ItemSearch;
use App\Http\Resources\FeedItemResource;
use App\Models\FeedItem;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SearchController extends Controller
{
    private const PER_PAGE = 30;

    /**
     * Find items in the feeds the user follows, newest first.
     */
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $search = ItemSearch::fromRequest($request, $user);

        return Inertia::render('search', [
            'search' => $search->text,
            'scope' => ['type' => $search->type, 'id' => $search->id],
            'period' => $search->period?->value,
            'total' => fn (): int => $search->items()->count(),
            'items' => Inertia::scroll(function () use ($search, $user) {
                $subscriptions = $search->subscriptions()->with(['feed', 'category'])->get()->keyBy('feed_id');

                return FeedItemResource::collection($search->items()
                    ->forList($user)
                    ->orderByDesc('sort_at')
                    ->orderByDesc('id')
                    ->cursorPaginate(self::PER_PAGE)
                    ->through(fn (FeedItem $item): FeedItem => $item->setRelation('subscription', $subscriptions[$item->feed_id])));
            }),
        ]);
    }
}
