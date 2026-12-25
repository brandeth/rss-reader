<?php

namespace App\Actions\Feeds;

use App\Models\Feed;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class AddStarterFeeds
{
    /**
     * Subscribe a user to the curated feeds, keeping any subscriptions they already have.
     */
    public function handle(User $user): void
    {
        DB::transaction(function () use ($user): void {
            $position = 0;

            foreach (config()->array('feeds.starter') as $name => $feeds) {
                $category = $user->categories()->firstOrCreate(['name' => $name], ['position' => $position++]);

                foreach ($feeds as $attributes) {
                    $feed = Feed::firstOrCreate(['url' => $attributes['url']], $attributes);

                    $user->subscriptions()->firstOrCreate(['feed_id' => $feed->id], ['category_id' => $category->id]);
                }
            }
        });
    }
}
