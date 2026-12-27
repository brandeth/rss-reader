<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\FeedSettingsUpdateRequest;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class FeedSettingsController extends Controller
{
    /**
     * Show the settings for the user's feeds.
     */
    public function edit(): Response
    {
        return Inertia::render('settings/feeds');
    }

    /**
     * Save how often the user's feeds are checked.
     */
    public function update(FeedSettingsUpdateRequest $request): RedirectResponse
    {
        $request->user()->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Feed settings saved.')]);

        return to_route('feed-settings.edit');
    }
}
