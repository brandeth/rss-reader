<?php

namespace App\Http\Controllers;

use App\Models\FeedItem;
use App\Models\ItemRead;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ItemReadController extends Controller
{
    /**
     * Mark an item as read.
     */
    public function store(Request $request, FeedItem $item): RedirectResponse
    {
        Gate::authorize('view', $item);

        ItemRead::query()->insertOrIgnore(['user_id' => $request->user()->id, 'feed_item_id' => $item->id]);

        return back();
    }

    /**
     * Mark an item as unread.
     */
    public function destroy(Request $request, FeedItem $item): RedirectResponse
    {
        Gate::authorize('view', $item);

        $item->reads()->where('user_id', $request->user()->id)->delete();

        return back();
    }
}
