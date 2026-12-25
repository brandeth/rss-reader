<?php

namespace App\Actions\Feeds;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class AddStarterFeeds
{
    public function __construct(private LoadStarterFeeds $loadStarterFeeds) {}

    /**
     * Subscribe a user to the curated feeds, keeping any subscriptions they already have.
     */
    public function handle(User $user): void
    {
        DB::transaction(function () use ($user): void {
            $starterFeeds = $this->loadStarterFeeds->handle();
            $position = 0;

            foreach (config()->array('feeds.starter') as $name => $feeds) {
                $category = $user->categories()->firstOrCreate(['name' => $name], ['position' => $position++]);

                foreach ($feeds as $attributes) {
                    $user->subscriptions()->firstOrCreate(
                        ['feed_id' => $starterFeeds[$attributes['url']]->id],
                        ['category_id' => $category->id, 'custom_title' => $attributes['title']],
                    );
                }
            }
        });
    }
}
