<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\LookUpFeed;
use App\Exceptions\FeedException;
use App\Http\Requests\StoreSubscriptionRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class FeedLookupController extends Controller
{
    /**
     * Find the feed at an address without following it.
     *
     * @throws ValidationException
     */
    public function __invoke(StoreSubscriptionRequest $request, LookUpFeed $lookUpFeed): JsonResponse
    {
        try {
            $feed = $lookUpFeed->handle($request->user(), $request->validated('url'));
        } catch (FeedException $exception) {
            throw ValidationException::withMessages(['url' => $exception->getMessage()]);
        }

        return response()->json(['feed' => $feed]);
    }
}
