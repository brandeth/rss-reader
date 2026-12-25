<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Notes when a guest was last active, so that abandoned guest accounts can be deleted.
 */
class RecordGuestActivity
{
    private const INTERVAL_MINUTES = 5;

    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user?->is_guest && $user->last_seen_at?->isAfter(now()->subMinutes(self::INTERVAL_MINUTES)) !== true) {
            $user->forceFill(['last_seen_at' => now()])->save();
        }

        return $next($request);
    }
}
