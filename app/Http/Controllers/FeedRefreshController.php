<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\RefreshFeed;
use App\Enums\FeedStatus;
use App\Jobs\RefreshFeedJob;
use App\Models\Feed;
use App\Models\Subscription;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class FeedRefreshController extends Controller
{
    /**
     * Check all of the user's feeds in the background, except those that were just checked.
     */
    public function all(Request $request): RedirectResponse
    {
        $feeds = Feed::query()
            ->whereHas('subscriptions', fn (Builder $query) => $query->where('user_id', $request->user()->id))
            ->where(fn (Builder $query) => $query
                ->whereNull('last_attempted_at')
                ->orWhere('last_attempted_at', '<', now()->subMinute()))
            ->get();

        foreach ($feeds as $feed) {
            RefreshFeedJob::dispatch($feed);
        }

        Inertia::flash('toast', [
            'type' => 'info',
            'message' => $feeds->isEmpty()
                ? __('Your feeds were checked less than a minute ago.')
                : trans_choice('{1} Checking 1 feed for new articles.|[2,*] Checking :count feeds for new articles.', $feeds->count()),
        ]);

        return back();
    }

    /**
     * Check one feed right away, so that the user sees whether it works.
     */
    public function one(Subscription $subscription, RefreshFeed $refreshFeed): RedirectResponse
    {
        Gate::authorize('update', $subscription);

        $feed = $subscription->feed;
        $refreshFeed->handle($feed);

        Inertia::flash('toast', $feed->status === FeedStatus::Active
            ? ['type' => 'success', 'message' => __('“:title” is up to date.', ['title' => $subscription->title()])]
            : ['type' => 'error', 'message' => $feed->last_error?->message() ?? __('The feed could not be checked.')]);

        return back();
    }
}
