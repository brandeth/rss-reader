<?php

namespace App\Policies;

use App\Models\FeedItem;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class FeedItemPolicy
{
    /**
     * Users can only see items from feeds they subscribe to.
     */
    public function view(User $user, FeedItem $feedItem): Response
    {
        return $user->subscriptions()->where('feed_id', $feedItem->feed_id)->exists()
            ? Response::allow()
            : Response::denyAsNotFound();
    }
}
