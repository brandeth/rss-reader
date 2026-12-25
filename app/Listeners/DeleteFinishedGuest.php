<?php

namespace App\Listeners;

use App\Actions\Guests\DeleteGuest;
use App\Actions\Guests\StartGuestSession;
use App\Models\User;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;

class DeleteFinishedGuest
{
    public function __construct(private DeleteGuest $deleteGuest) {}

    /**
     * Delete the guest when the visitor logs in to an account they already had.
     */
    public function handleLogin(Login $event): void
    {
        $guestId = session()->pull(StartGuestSession::SESSION_KEY);

        if ($guestId !== null && $guestId !== $event->user->getAuthIdentifier()) {
            $this->deleteGuest->handle($guestId);
        }
    }

    public function handleLogout(Logout $event): void
    {
        if ($event->user instanceof User && $event->user->is_guest) {
            $this->deleteGuest->handle($event->user->id);
        }
    }
}
