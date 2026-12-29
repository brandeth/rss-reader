<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\PreviewFeed;
use App\Exceptions\FeedException;
use App\Http\Requests\PreviewFeedRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class FeedPreviewController extends Controller
{
    /**
     * Get the latest headlines of a curated feed without following it.
     *
     * @throws ValidationException
     */
    public function __invoke(PreviewFeedRequest $request, PreviewFeed $previewFeed): JsonResponse
    {
        try {
            $headlines = $previewFeed->handle($request->validated('url'));
        } catch (FeedException $exception) {
            throw ValidationException::withMessages(['url' => $exception->getMessage()]);
        }

        return response()->json(['headlines' => $headlines]);
    }
}
