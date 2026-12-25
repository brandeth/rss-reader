<?php

namespace Database\Seeders;

use App\Actions\Feeds\AddStarterFeeds;
use App\Models\User;
use Illuminate\Database\Seeder;

class StarterFeedSeeder extends Seeder
{
    /**
     * Give the starter feeds to every user who does not follow any feeds yet.
     */
    public function run(AddStarterFeeds $addStarterFeeds): void
    {
        User::query()->whereDoesntHave('subscriptions')->lazyById()->each($addStarterFeeds->handle(...));
    }
}
