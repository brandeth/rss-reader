<?php

namespace App\Actions\Guests;

use App\Models\Feed;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class DeleteGuest
{
    /**
     * Delete a guest with everything they saved, and the feeds they added that nobody else follows.
     *
     * An account that is not a guest, or no longer one, is left alone.
     */
    public function handle(int $id): void
    {
        DB::transaction(function () use ($id): void {
            $guest = User::query()->where('is_guest', true)->lockForUpdate()->find($id);

            if ($guest === null) {
                return;
            }

            $feedIds = $guest->subscriptions()->pluck('feed_id');
            $guest->delete();

            Feed::query()->whereKey($feedIds)->unused()->delete();
        });
    }
}
