<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Notes when the app was last used, so that a host can pause the feed updates while nobody does.
 */
class RecordVisit
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $file = config('feeds.last_visit_file');

        if (is_string($file)) {
            touch($file);
        }

        return $next($request);
    }
}
