<?php

namespace App\Console\Commands;

use App\Actions\Feeds\LoadCuratedFeeds;
use App\Jobs\RefreshFeedJob;
use App\Models\Feed;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('feeds:refresh')]
#[Description('Queue a refresh of every feed that is due')]
class RefreshDueFeeds extends Command
{
    /**
     * Execute the console command.
     */
    public function handle(LoadCuratedFeeds $loadCuratedFeeds): int
    {
        $loadCuratedFeeds->handle();

        $count = 0;

        foreach (Feed::query()->due()->lazyById(200) as $feed) {
            RefreshFeedJob::dispatch($feed);
            $count++;
        }

        $this->components->info("Queued {$count} feeds.");

        return self::SUCCESS;
    }
}
