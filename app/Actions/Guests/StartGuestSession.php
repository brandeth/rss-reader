<?php

namespace App\Actions\Guests;

use App\Actions\Feeds\AddStarterFeeds;
use App\Jobs\RefreshFeedJob;
use App\Models\Feed;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class StartGuestSession
{
    /** Remembers the guest in the session, so the account can be deleted when somebody else logs in. */
    public const SESSION_KEY = 'guest_id';

    public function __construct(private AddStarterFeeds $addStarterFeeds) {}

    /**
     * Sign the visitor in to a new temporary account that already follows the curated feeds.
     */
    public function handle(Request $request): User
    {
        $guest = DB::transaction(function (): User {
            $guest = new User;
            $guest->forceFill([
                'name' => __('Guest'),
                'is_guest' => true,
                'email_verified_at' => now(),
                'last_seen_at' => now(),
            ])->save();

            $this->addStarterFeeds->handle($guest);

            return $guest;
        });

        // The scheduler keeps these feeds up to date, but on a new installation it may not have run yet.
        Feed::query()->starter()->whereNull('last_attempted_at')->each(
            fn (Feed $feed) => RefreshFeedJob::dispatch($feed),
        );

        Auth::login($guest);
        $request->session()->regenerate();
        $request->session()->put(self::SESSION_KEY, $guest->id);

        return $guest;
    }
}
