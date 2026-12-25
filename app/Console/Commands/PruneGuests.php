<?php

namespace App\Console\Commands;

use App\Actions\Guests\DeleteGuest;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('guests:prune')]
#[Description('Delete guest accounts whose session has ended')]
class PruneGuests extends Command
{
    /** Activity is only recorded every few minutes, so a session can be a little newer than it looks. */
    private const MARGIN_MINUTES = 10;

    /**
     * Execute the console command.
     */
    public function handle(DeleteGuest $deleteGuest): int
    {
        $endedBefore = now()->subMinutes(config()->integer('session.lifetime') + self::MARGIN_MINUTES);
        $count = 0;

        foreach (User::query()->where('is_guest', true)->where('last_seen_at', '<', $endedBefore)->lazyById(200) as $guest) {
            $deleteGuest->handle($guest->id);
            $count++;
        }

        $this->components->info("Deleted {$count} guests.");

        return self::SUCCESS;
    }
}
