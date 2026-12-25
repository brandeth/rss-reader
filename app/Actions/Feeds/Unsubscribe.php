<?php

namespace App\Actions\Feeds;

use App\Models\Feed;
use App\Models\ItemRead;
use App\Models\Subscription;
use Illuminate\Support\Facades\DB;

class Unsubscribe
{
    /**
     * Remove a subscription with its read items, and the feed itself when nobody else needs it.
     */
    public function handle(Subscription $subscription): void
    {
        DB::transaction(function () use ($subscription): void {
            ItemRead::query()
                ->where('user_id', $subscription->user_id)
                ->whereIn('feed_item_id', $subscription->items()->select('id'))
                ->delete();

            $subscription->delete();

            Feed::query()->whereKey($subscription->feed_id)->unused()->delete();
        });
    }
}
