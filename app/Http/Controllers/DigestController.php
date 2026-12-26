<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\BuildDigest;
use App\Enums\DigestPeriod;
use App\Http\Resources\FeedItemResource;
use App\Models\FeedItem;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DigestController extends Controller
{
    /**
     * Show a short selection of what the user's feeds published lately.
     */
    public function __invoke(Request $request, BuildDigest $buildDigest): Response
    {
        $user = $request->user();
        $period = DigestPeriod::tryFrom($request->string('period')->toString()) ?? DigestPeriod::Day;

        return Inertia::render('digest', [
            'period' => $period->value,
            'followsFeeds' => fn (): bool => $user->subscriptions()->exists(),
            'sections' => fn (): array => $buildDigest->handle($user, $period)
                ->map(fn (array $section): array => [
                    'id' => $section['category']?->id,
                    'name' => $section['category']->name ?? __('Uncategorized'),
                    'total' => $section['total'],
                    'items' => $section['items']->map(fn (FeedItem $item): array => [
                        ...FeedItemResource::make($item)->resolve($request),
                        'reason' => $item->getAttribute('reason'),
                    ])->all(),
                ])
                ->all(),
        ]);
    }
}
