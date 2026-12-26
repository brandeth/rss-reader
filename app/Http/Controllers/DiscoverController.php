<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\FeedCatalogue;
use App\Actions\Feeds\FollowSuggestedFeeds;
use App\Http\Requests\FollowSuggestedFeedsRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DiscoverController extends Controller
{
    /**
     * Show the curated feeds by category, and which ones the user follows.
     */
    public function index(Request $request, FeedCatalogue $catalogue): Response
    {
        return Inertia::render('discover', [
            'topics' => fn (): array => $catalogue->topicsFor($request->user()),
        ]);
    }

    /**
     * Follow one or more of the curated feeds.
     */
    public function store(FollowSuggestedFeedsRequest $request, FollowSuggestedFeeds $followSuggestedFeeds): RedirectResponse
    {
        $count = $followSuggestedFeeds->handle($request->user(), $request->validated('feeds'));

        Inertia::flash('toast', ['type' => 'success', 'message' => trans_choice(
            '{0} You already follow these feeds.|{1} You now follow :count more feed.|[2,*] You now follow :count more feeds.',
            $count,
        )]);

        return back();
    }
}
