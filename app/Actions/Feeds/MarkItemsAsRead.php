<?php

namespace App\Actions\Feeds;

use App\Models\FeedItem;
use App\Models\ItemRead;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class MarkItemsAsRead
{
    /**
     * Mark every unread item of the given subscriptions as read.
     *
     * @param  Builder<Subscription>  $subscriptions
     * @param  int  $throughItemId  The newest item the user could have seen. Items that arrived later stay unread.
     * @param  string  $batchId  Identifies the items, so that the change can be undone.
     * @return int The number of items that were marked.
     */
    public function handle(User $user, Builder $subscriptions, int $throughItemId, string $batchId): int
    {
        $items = FeedItem::query()
            ->whereIn('feed_id', $subscriptions->select('feed_id'))
            ->where('id', '<=', $throughItemId)
            ->unreadBy($user)
            ->selectRaw('cast(? as integer) as user_id, id, ? as batch_id', [$user->id, $batchId]);

        return ItemRead::query()->insertOrIgnoreUsing(['user_id', 'feed_item_id', 'batch_id'], $items);
    }
}
