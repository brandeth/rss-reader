<?php

namespace App\Jobs;

use App\Actions\Feeds\FetchFeedIcon;
use App\Models\FeedIcon;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\DeleteWhenMissingModels;
use Illuminate\Queue\Attributes\Timeout;
use Illuminate\Queue\Attributes\Tries;
use Illuminate\Queue\Attributes\UniqueFor;

#[DeleteWhenMissingModels]
#[Timeout(30)]
#[Tries(1)]
#[UniqueFor(3600)]
class FetchFeedIconJob implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    public function __construct(public FeedIcon $icon) {}

    public function handle(FetchFeedIcon $fetchIcon): void
    {
        $fetchIcon->handle($this->icon);
    }

    public function uniqueId(): string
    {
        return (string) $this->icon->id;
    }
}
