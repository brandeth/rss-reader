<?php

namespace App\Jobs;

use App\Actions\Feeds\RefreshFeed;
use App\Models\Feed;
use DateTimeInterface;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\DeleteWhenMissingModels;
use Illuminate\Queue\Attributes\MaxExceptions;
use Illuminate\Queue\Attributes\Timeout;
use Illuminate\Queue\Attributes\UniqueFor;
use Illuminate\Queue\Middleware\RateLimited;

#[DeleteWhenMissingModels]
#[MaxExceptions(1)]
#[Timeout(60)]
#[UniqueFor(3600)]
class RefreshFeedJob implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    public function __construct(public Feed $feed) {}

    public function handle(RefreshFeed $refreshFeed): void
    {
        $refreshFeed->handle($this->feed);
    }

    public function uniqueId(): string
    {
        return (string) $this->feed->id;
    }

    /**
     * Waiting for the rate limit counts as an attempt, so attempts are limited by time instead.
     */
    public function retryUntil(): DateTimeInterface
    {
        return now()->addHour();
    }

    /**
     * @return list<object>
     */
    public function middleware(): array
    {
        return [new RateLimited('feed-hosts')];
    }
}
