<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\FeedCatalogue;
use App\Actions\Feeds\FollowSuggestedFeeds;
use App\Http\Requests\FollowSuggestedFeedsRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OnboardingController extends Controller
{
    /**
     * Let a new user choose their first feeds.
     */
    public function show(Request $request, FeedCatalogue $catalogue): Response|RedirectResponse
    {
        if ($request->user()->onboarded_at !== null) {
            return to_route('discover');
        }

        return Inertia::render('onboarding', [
            'topics' => fn (): array => $catalogue->topicsFor($request->user()),
        ]);
    }

    /**
     * Follow the chosen feeds and start reading.
     */
    public function store(FollowSuggestedFeedsRequest $request, FollowSuggestedFeeds $followSuggestedFeeds): RedirectResponse
    {
        $count = $followSuggestedFeeds->handle($request->user(), $request->validated('feeds'));
        $this->finish($request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => trans_choice(
            '{0} You already follow these feeds.|{1} You now follow :count feed.|[2,*] You now follow :count feeds.',
            $count,
        )]);

        return to_route('dashboard');
    }

    /**
     * Continue without choosing feeds.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $this->finish($request->user());

        return to_route('dashboard');
    }

    private function finish(User $user): void
    {
        $user->forceFill(['onboarded_at' => now()])->save();
    }
}
